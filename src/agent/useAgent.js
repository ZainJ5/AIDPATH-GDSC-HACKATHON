import { useEffect, useMemo, useRef, useState } from 'react';
import { PROTOCOLS, stepSpeech } from '../data/protocols.js';
import { decide, DEFAULT_MODELS } from './gemini.js';
import { stateLine } from './prompt.js';
import { LINES, QUICK, asksEta, breathingAnswer, join, navCommand, triage, vitals, wantsAmbulance, wantsCamera, wantsRecall, yesNo } from './localBrain.js';
import { EMPTY_CONTEXT, PARTS, WHO, acknowledgement, contextLine, readContext } from './context.js';
import { speak, stopSpeaking, unlockSpeech } from '../speech/tts.js';
import { listen, sttSupported } from '../speech/stt.js';
import { unlockAudio } from '../speech/beat.js';
import { etaMinutes } from '../sim/geo.js';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODELS = (import.meta.env.VITE_GEMINI_MODELS || '').split(',').map((s) => s.trim()).filter(Boolean);

// The model must never state an arrival time of its own. Any sentence of its
// reply that puts a number of minutes next to the ambulance is corrected to the
// live figure, or dropped when no ambulance is on the road.
const ARRIVAL = /ایمبولینس|ambulance|एम्बुलेंस|پہنچ|arriv|reach|पहुंच/i;
const MINUTES = /([0-9۰-۹०-९]+)(\s*)(منٹ|minutes?|mins?|मिनट)/i;
function fixEta(text, minutes) {
  if (!text) return text;
  return text
    .split(/(?<=[۔.!?؟।])\s+/)
    .map((sentence) => {
      if (!ARRIVAL.test(sentence) || !MINUTES.test(sentence)) return sentence;
      return minutes == null ? '' : sentence.replace(MINUTES, (_, n, gap, unit) => `${minutes}${gap}${unit}`);
    })
    .filter(Boolean)
    .join(' ');
}

// Protocols where the rescuer's hands are busy: never interrupt with the camera.
const HANDS_BUSY = new Set(['cpr', 'choking']);

const INITIAL = {
  phase: 'idle', // idle | active | handover
  mode: 'idle', // idle | speaking | listening | thinking
  caption: null, // line currently being spoken: { ur, en }
  heard: '', // what the user is saying / last said
  guide: null, // { id, step, done }
  severity: null,
  brief: '',
  seen: '', // last camera observation
  log: [],
  quick: [],
  ctx: EMPTY_CONTEXT, // what we know about the casualty: { who, part }
  offer: null, // ambulance question: null | 'pending' (asked, on screen) | 'declined'
  cameraOpen: false,
  analyzing: false,
  muted: false,
  metronome: false,
  micDenied: false,
  startedAt: 0,
};

function createController(S, render) {
  const put = (patch) => { Object.assign(S.ui, patch); render({ ...S.ui }); };
  let logId = 0;
  const log = (kind, ur, en) => put({ log: [...S.ui.log, { id: ++logId, at: Date.now(), kind, ur, en }] });
  const active = () => S.ui.phase === 'active';

  // The dispatch hook's state as of this instant (React state can be a render behind).
  const sosPhase = () => S.dispatch.peek().sos.phase;
  const sosOff = () => { const p = sosPhase(); return p === 'idle' || p === 'recalled'; };
  const stepLine = (id, i) => stepSpeech(id, i, S.ui.ctx);

  // ------------------------------------------------------------ speech out
  // A queued line may be a function: it is evaluated when its turn to be spoken
  // comes, so figures such as the ambulance ETA are current, not minutes old.
  const pump = () => {
    if (S.speaking) return;
    let line = null;
    while (S.queue.length && !line) {
      const next = S.queue.shift();
      line = typeof next === 'function' ? next() : next;
    }
    if (!line) return afterSpeech();
    S.speaking = true;
    put({ mode: 'speaking', caption: line });
    speak(line, S.lang, { muted: S.ui.muted, onEnd: () => { S.speaking = false; pump(); } });
  };
  const say = (...lines) => {
    stopListening();
    S.queue.push(...lines.filter(Boolean));
    pump();
  };
  // News from the dispatch network (ambulance assigned, volunteer arriving). It
  // must never cut the user off mid-sentence, and it survives an interruption.
  const announce = (line) => {
    S.queue.push(typeof line === 'function' ? Object.assign(line, { keep: true }) : { ...line, keep: true });
    const userTalking = S.stopListen && S.ui.heard;
    if (userTalking) return;
    stopListening();
    pump();
  };
  const interrupt = () => {
    S.queue = S.queue.filter((l) => l.keep);
    S.speaking = false;
    stopSpeaking();
  };

  // ------------------------------------------------------------- speech in
  function stopListening() {
    S.stopListen?.();
    S.stopListen = null;
  }
  function startListening() {
    stopListening();
    if (!sttSupported || S.ui.micDenied) return put({ mode: 'idle' });
    put({ mode: 'listening', heard: '' });
    S.stopListen = listen({
      lang: S.lang,
      onInterim: (text) => put({ heard: text }),
      onFinal: (text) => { S.stopListen = null; S.silent = 0; handleUser(text); },
      onEnd: (reason) => {
        S.stopListen = null;
        if (!active()) return;
        if (reason === 'denied') {
          S.awaitingOffer = false;
          put({ micDenied: true, mode: 'idle' });
          return pump();
        }
        S.silent++;
        if (S.awaitingOffer) {
          // We asked "shall I send an ambulance?" and heard nothing back. When a
          // life is at risk, silence means send; otherwise the question stays on
          // screen and the guide carries on.
          S.awaitingOffer = false;
          if (S.ui.severity === 'critical' && sosOff()) {
            sendSos(S.ui.brief || 'No answer from caller — ambulance sent as a precaution');
            return say(LINES.offerNoAnswer);
          }
          return pump();
        }
        if (S.queue.length) return pump();
        // Someone opened the app and has not managed to speak: point at the buttons, once.
        if (!S.heardAnything && S.silent === 2 && !S.ui.guide) return say(LINES.silence);
        if (reason === 'silence' && S.silent < 3) return startListening();
        put({ mode: 'idle' });
      },
    });
  }
  function afterSpeech() {
    if (S.pendingCamera) {
      S.pendingCamera = false;
      return put({ cameraOpen: true, mode: 'idle' });
    }
    // Without a working microphone nobody can answer aloud: the question stays on screen as buttons.
    if (S.awaitingOffer && (!sttSupported || S.ui.micDenied)) S.awaitingOffer = false;
    // The step was held back while we asked about the ambulance: read it now.
    if (S.pendingStep && !S.awaitingOffer && active() && S.ui.guide && !S.thinking) {
      S.pendingStep = false;
      return say(stepLine(S.ui.guide.id, S.ui.guide.step));
    }
    if (active() && !S.ui.cameraOpen && !S.thinking) startListening();
    else put({ mode: S.thinking ? 'thinking' : 'idle' });
  }

  // ------------------------------------------------------------ app actions
  function pingVolunteers() {
    if (S.dispatch.alertVolunteers()) log('volunteer', 'قریبی رضاکاروں کو اطلاع بھیج دی گئی', 'Nearby volunteers alerted');
  }
  function sendSos(brief) {
    const started = S.dispatch.dispatch(brief || S.ui.brief);
    S.awaitingOffer = false;
    put(brief ? { brief, offer: null } : { offer: null });
    if (started) {
      log('sos', 'تمام ایمبولینس سروسز کو SOS اور لوکیشن بھیج دی گئی', 'SOS and location broadcast to every ambulance service');
      const g = S.ui.guide;
      if (g && PROTOCOLS[g.id].volunteers) pingVolunteers();
    }
    return started;
  }

  // One line for the crew: the protocol's summary plus what the caller told us.
  function briefFor(id) {
    const { who, part } = S.ui.ctx;
    const extra = [
      part ? `injury: ${PARTS[part].en}` : null,
      who === 'self' ? 'caller is the casualty' : who ? `casualty is ${WHO[who].en.replace('your', "the caller's")}` : null,
    ].filter(Boolean);
    return extra.length ? `${PROTOCOLS[id].brief} (${extra.join('; ')})` : PROTOCOLS[id].brief;
  }

  // Ask about the ambulance once. Ask a second time only if the case has since become life-threatening.
  const shouldOffer = (severity) => sosOff() && (!S.offered || (severity === 'critical' && S.offeredAt !== 'critical'));
  function openOffer(severity) {
    S.offered = true;
    S.offeredAt = severity;
    S.awaitingOffer = true;
    put({ offer: 'pending' });
  }

  function answerOffer(yes) {
    interrupt();
    stopListening();
    S.awaitingOffer = false;
    S.heardAnything = true;
    if (yes) {
      sendSos(S.ui.brief || 'Caller requested an ambulance');
      return say(LINES.offerSent);
    }
    put({ offer: 'declined' });
    log('declined', 'کالر نے ایمبولینس سے منع کیا', 'Caller declined an ambulance');
    say(LINES.offerDeclined);
  }

  function recallAmbulance() {
    interrupt();
    stopListening();
    S.awaitingOffer = false;
    const result = S.dispatch.recall();
    if (result === 'too_late') return say(LINES.recallTooLate);
    if (result === 'none') return S.ui.offer === 'pending' ? answerOffer(false) : say(LINES.recallNothing);
    S.queue = []; // drop queued news about the unit that is no longer coming
    S.offered = true;
    S.offeredAt = 'critical'; // they sent it back: do not offer again on our own
    put({ offer: 'declined' });
    log('recalled', 'کالر کے کہنے پر ایمبولینس واپس بھیج دی گئی', 'Ambulance sent back at the caller’s request');
    say(LINES.recalled);
  }

  // `hold` keeps the step on screen but unspoken until the ambulance question is settled.
  function gotoStep(id, index, lead, { hold = false } = {}) {
    const p = PROTOCOLS[id];
    const i = Math.max(0, Math.min(p.steps.length - 1, index));
    // Never ask what we were already told.
    if (p.steps[i].ask === 'breathing' && !hold) {
      if (S.known.breathing === 'no') return answerBreathing('no', 'Already reported: not breathing');
      if (S.known.breathing === 'yes' && S.known.awake !== 'yes') return answerBreathing('yes', 'Already reported: breathing');
      if (S.known.awake === 'yes') {
        put({ guide: { id, step: Math.max(0, i - 1), done: true }, metronome: false, quick: [] });
        return say(lead, LINES.guideEnd);
      }
    }
    const changed = S.ui.guide?.id !== id;
    put({
      guide: { id, step: i, done: false },
      metronome: Boolean(p.steps[i].metronome),
      quick: p.steps[i].ask ? QUICK.breathing : QUICK.nav,
      severity: changed ? p.severity : S.ui.severity,
    });
    if (changed) log('guide', `رہنمائی شروع: ${p.title.ur}`, `Guide started: ${p.title.en}`);
    S.pendingStep = hold;
    if (hold) say(lead);
    else say(lead, stepLine(id, i));
  }

  function nav(dir) {
    const g = S.ui.guide;
    if (!g) return;
    const p = PROTOCOLS[g.id];
    interrupt();
    S.awaitingOffer = false;
    S.pendingStep = false;
    if (dir === 'repeat') return say(stepLine(g.id, g.step));
    if (dir === 'prev') return gotoStep(g.id, g.step - 1);
    if (p.steps[g.step].ask) return say(LINES.breathingUnclear);
    if (g.step >= p.steps.length - 1) {
      // CPR has no "finished": keep them pushing until help takes over.
      if (g.id === 'cpr') return say(stepLine(g.id, g.step));
      put({ guide: { ...g, done: true }, quick: [] });
      return say(LINES.guideEnd);
    }
    gotoStep(g.id, g.step + 1);
  }

  function remember(userText, summary) {
    S.history.push(
      { role: 'user', parts: [{ text: userText }] },
      { role: 'model', parts: [{ text: JSON.stringify(summary) }] },
    );
    if (S.history.length > 16) S.history.splice(0, S.history.length - 16);
  }

  // Update what we know about the casualty from one utterance.
  function learn(text, emergency) {
    const found = readContext(text, { emergency });
    const ctx = { ...S.ui.ctx };
    // The body part is only trusted from the sentence that names the emergency
    // ("my hand is burnt"), not from a later "I am pressing with my hand".
    if (found.part && emergency) ctx.part = found.part;
    if (found.who && (emergency || !ctx.who)) ctx.who = found.who;
    if (ctx.who !== S.ui.ctx.who || ctx.part !== S.ui.ctx.part) put({ ctx });
    const v = vitals(text);
    if (v.awake) S.known = { awake: v.awake, breathing: v.breathing };
    else if (v.breathing) S.known.breathing = v.breathing;
  }

  function startProtocol(id, userText, { step = 0, lead } = {}) {
    const p = PROTOCOLS[id];
    interrupt();
    const brief = briefFor(id);
    put({ brief });
    remember(userText, { protocol: id, severity: p.severity, actions: [] });
    const ack = lead || acknowledgement(id, S.ui.ctx);
    if (!sosOff()) {
      // Help is already on its way: update the crew and get on with the guide.
      S.dispatch.dispatch(brief);
      if (p.volunteers) pingVolunteers();
      return gotoStep(id, step, ack || LINES.ok);
    }
    if (shouldOffer(p.severity)) {
      openOffer(p.severity);
      return gotoStep(id, step, join(ack, LINES.offer), { hold: true });
    }
    gotoStep(id, step, ack || LINES.ok);
  }

  function answerBreathing(answer, userText = answer) {
    interrupt();
    S.askedAgain = false;
    S.heardAnything = true;
    if (answer === 'yes') {
      log('user', 'سانس چل رہی ہے', 'Casualty is breathing');
      startProtocol('recovery', userText, { lead: LINES.breathingYes });
    } else {
      log('user', 'سانس نہیں چل رہی', 'Casualty is NOT breathing');
      startProtocol('cpr', userText, { lead: LINES.breathingNo });
    }
  }

  function escalate() {
    log('user', 'مریض بے ہوش ہو گیا', 'Casualty became unresponsive');
    startProtocol('collapse', 'The person has become unresponsive', { lead: LINES.escalate });
  }

  function openCamera(spoken) {
    interrupt();
    stopListening();
    if (spoken) { S.pendingCamera = true; return say(LINES.cameraOpen); }
    put({ cameraOpen: true, mode: 'idle' });
  }
  function closeCamera() {
    put({ cameraOpen: false, analyzing: false });
    if (active() && !S.speaking && !S.thinking) startListening();
  }

  // ------------------------------------------------------------- the brain
  function snapshot() {
    const { sos, vol } = S.dispatch.peek();
    const g = S.ui.guide;
    const p = g && PROTOCOLS[g.id];
    const step = p?.steps[g.step];
    const eta = S.dispatch.etaNow();
    return {
      sos: sos.phase === 'idle' ? 'not_sent' : sos.phase === 'recalled' ? 'sent_back_by_caller' : sos.phase,
      offer: !sosOff() ? null : S.ui.offer === 'pending' ? 'asked_waiting_for_answer' : S.ui.offer === 'declined' ? 'declined_by_caller' : 'not_asked',
      ambulance: sos.unit && sos.phase === 'enroute' && eta != null
        ? `${sos.service.en}, arrives in ${etaMinutes(eta)} min`
        : sos.phase === 'broadcasting' ? 'being assigned, arrival time not known yet' : null,
      volunteers: vol.phase === 'idle' ? 'not_alerted' : `${vol.phase}${vol.volunteer ? ` (${vol.volunteer.en})` : ''}`,
      guide: g ? `${g.id} step ${g.step + 1}/${p.steps.length} "${step.en[0]}"${g.done ? ' (all steps done)' : ''}` : null,
      waiting: step?.ask && !g.done ? step.ask : null,
      known: contextLine(S.ui.ctx),
      lang: S.lang === 'en' ? 'english' : 'urdu',
    };
  }

  function applyDecision(d, userText) {
    const actions = new Set(d.actions || []);
    const eta = sosPhase() === 'enroute' ? S.dispatch.etaNow() : null;
    const minutes = eta == null ? null : etaMinutes(eta);
    let line = { ur: fixEta(d.say_ur, minutes), hi: fixEta(d.say_deva, minutes), en: fixEta(d.say_en || d.say_ur, minutes) };
    if (!line.ur) line = LINES.ok;
    const patch = {};
    if (d.severity && d.severity !== 'unknown') patch.severity = d.severity;
    if (d.brief_en) patch.brief = d.brief_en;
    if (d.seen) patch.seen = d.seen;
    const ctx = { who: WHO[d.patient] ? d.patient : S.ui.ctx.who, part: PARTS[d.body_part] ? d.body_part : S.ui.ctx.part };
    if (ctx.who !== S.ui.ctx.who || ctx.part !== S.ui.ctx.part) patch.ctx = ctx;
    put(patch);
    if (d.seen) log('camera', `کیمرے نے دیکھا: ${d.seen}`, `Camera saw: ${d.seen}`);

    if (actions.has('cancel_sos') && !sosOff()) return recallAmbulance();

    const target = PROTOCOLS[d.protocol] ? d.protocol : null;
    const urgent = d.severity === 'critical' || d.severity === 'urgent';
    let hold = false;
    if (sosOff()) {
      // An ambulance goes out only on the caller's word: they asked for one, or
      // said yes to our question. Anything else becomes the question.
      const agreed = S.ui.offer === 'pending' || wantsAmbulance(userText);
      if (actions.has('dispatch_sos') && agreed) {
        sendSos(d.brief_en || (target && briefFor(target)) || S.ui.brief || 'Caller requested an ambulance');
      } else if (actions.has('decline_ambulance')) {
        S.awaitingOffer = false;
        if (S.ui.offer === 'pending') log('declined', 'کالر نے ایمبولینس سے منع کیا', 'Caller declined an ambulance');
        put({ offer: 'declined' });
      } else if ((actions.has('dispatch_sos') || actions.has('offer_ambulance') || (target && urgent)) && shouldOffer(d.severity)) {
        openOffer(d.severity);
        hold = true;
        // Our own words for the question, so what is said always matches what the
        // app did: what we understood (or the model's reply), then the question.
        const asksAlready = actions.has('offer_ambulance') && /[؟?]/.test(line.ur);
        const said = actions.has('dispatch_sos') ? null : line;
        if (!asksAlready) line = join((target && acknowledgement(target, ctx)) || said, LINES.offer);
      }
    } else if (d.brief_en) {
      S.dispatch.dispatch(d.brief_en); // keep the crew's brief current
    }
    if (actions.has('alert_volunteers') && !sosOff()) pingVolunteers();
    if (actions.has('stop_metronome')) put({ metronome: false });
    if (actions.has('start_metronome') && (target || S.ui.guide?.id) === 'cpr') put({ metronome: true });

    const cur = S.ui.guide;
    const busy = HANDS_BUSY.has(target || cur?.id);
    if (actions.has('open_camera') && !busy && !d.seen && !hold) S.pendingCamera = true;

    if (target && target !== cur?.id) {
      put({ brief: d.brief_en || briefFor(target) });
      return gotoStep(target, 0, line, { hold });
    }
    if (cur && d.step && d.step !== 'none' && !hold) {
      say(line);
      const g = S.ui.guide;
      const p = PROTOCOLS[g.id];
      if (d.step === 'repeat') return S.queue.push(stepLine(g.id, g.step));
      const to = g.step + (d.step === 'next' ? 1 : -1);
      if (to < 0 || to >= p.steps.length || p.steps[g.step].ask) return;
      put({ guide: { id: g.id, step: to, done: false }, metronome: Boolean(p.steps[to].metronome), quick: p.steps[to].ask ? QUICK.breathing : QUICK.nav });
      return S.queue.push(stepLine(g.id, to));
    }
    if (!cur && d.quick_replies?.length) put({ quick: d.quick_replies.slice(0, 3) });
    say(line);
  }

  async function askGemini(text, image) {
    const ticket = ++S.ticket;
    S.thinking = true;
    put({ mode: 'thinking' });
    const stated = `${stateLine(snapshot())}\n${image ? '[CAMERA] ' : ''}${text}`;
    const parts = [{ text: stated }];
    if (image) parts.push({ inlineData: { mimeType: 'image/jpeg', data: image } });
    try {
      const d = await decide({ apiKey: API_KEY, contents: [...S.history, { role: 'user', parts }], models: MODELS.length ? MODELS : DEFAULT_MODELS });
      if (ticket !== S.ticket || S.ui.phase === 'idle') return;
      S.thinking = false;
      remember(stated, { say_ur: d.say_ur, protocol: d.protocol, severity: d.severity, actions: d.actions, seen: d.seen });
      applyDecision(d, text);
    } catch (err) {
      console.warn('[agent] language model unavailable, answering on-device:', err.message);
      if (ticket !== S.ticket || S.ui.phase === 'idle') return;
      S.thinking = false;
      if (image) return say(LINES.cameraFail);
      const id = triage(text);
      if (id && id !== S.ui.guide?.id) return startProtocol(id, text);
      say(S.ui.guide ? LINES.offline : LINES.notUnderstood);
    } finally {
      if (ticket === S.ticket) S.thinking = false;
    }
  }

  function handleUser(raw, { quiet = false } = {}) {
    const text = String(raw || '').trim();
    if (!text || S.ui.phase === 'idle') return;
    interrupt();
    stopListening();
    S.heardAnything = true;
    S.silent = 0;
    put({ heard: text });
    if (!quiet) log('user', text, text);

    const wasAsked = S.awaitingOffer;
    S.awaitingOffer = false;
    const id = triage(text);
    learn(text, Boolean(id));

    // "Send the ambulance back" comes first: "واپس" would otherwise read as "previous step".
    if (wantsRecall(text)) return recallAmbulance();
    // A plain yes / no right after "shall I send an ambulance?".
    if (wasAsked && !id) {
      const a = yesNo(text);
      if (a) return answerOffer(a === 'yes');
    }
    // "When will it get here?" is answered from the live clock, never estimated.
    if (asksEta(text) && !id) {
      const phase = sosPhase();
      if (phase === 'enroute') return say(() => { const eta = S.dispatch.etaNow(); return eta == null ? LINES.alreadyHere : LINES.assigned(S.dispatch.peek().sos.service, etaMinutes(eta)); });
      if (phase === 'broadcasting') return say(LINES.finding);
      if (!sosOff()) return say(LINES.alreadyHere);
      openOffer(S.ui.severity || 'urgent');
      return say(join(LINES.recallNothing, LINES.offer));
    }
    // An explicit request never needs a second question.
    const asked = wantsAmbulance(text) && sosOff();
    if (asked) sendSos(S.ui.brief || 'Caller requested an ambulance');

    const g = S.ui.guide;
    const step = g && PROTOCOLS[g.id].steps[g.step];

    if (step?.ask === 'breathing' && !g.done && !asked) {
      const a = breathingAnswer(text);
      // Unsure once: ask again, plainly. Unsure twice: treat as not breathing,
      // which is what resuscitation guidance says to do when in doubt.
      if (a === 'unsure' && !S.askedAgain) { S.askedAgain = true; return say(LINES.breathingUnclear); }
      if (a) return answerBreathing(a === 'yes' ? 'yes' : 'no', text);
    }
    if (g && !asked) {
      const dir = navCommand(text);
      if (dir) return nav(dir);
    }
    if (wantsCamera(text) && !HANDS_BUSY.has(g?.id)) return openCamera(true);

    // On-device triage answers instantly for a clear first report, and for a
    // patient who has got worse. Everything else is a question for the model.
    const worse = g && (id === 'cpr' || id === 'collapse') && g.id !== 'cpr' && g.id !== 'collapse';
    if (id && (!g || worse)) return startProtocol(id, text, asked ? { lead: LINES.offerSent } : {});
    if (asked) return say(LINES.offerSent);
    askGemini(text);
  }

  async function submitPhoto(base64) {
    put({ analyzing: true });
    log('camera', 'تصویر رہبر کو بھیج دی گئی', 'Photo sent to Rahbar for analysis');
    await askGemini('Here is a photo from the scene. Tell me what you see and what I should do.', base64);
    put({ analyzing: false, cameraOpen: false });
  }

  // -------------------------------------------------------- dispatch events
  function onEvent(type, data) {
    if (S.ui.phase === 'idle') return;
    if (type === 'assigned') {
      log('assigned', `${data.service.ur} نے قبول کیا — ایمبولینس ${data.unit.plate} روانہ`, `${data.service.en} accepted — ambulance ${data.unit.plate} en route`);
      // Read the ETA when the sentence is actually spoken (it may wait behind a
      // first-aid step), so the minutes said are the minutes on the screen.
      announce(() => {
        const eta = S.dispatch.etaNow();
        return eta == null ? null : LINES.assigned(data.service, etaMinutes(eta));
      });
    } else if (type === 'volunteer_accepted') {
      log('volunteer', `رضاکار ${data.volunteer.ur} آ رہے ہیں`, `Volunteer ${data.volunteer.en} is on the way`);
      announce(LINES.volunteerComing(data.volunteer));
    } else if (type === 'volunteer_arrived') {
      log('volunteer', `رضاکار ${data.volunteer.ur} پہنچ گئے`, `Volunteer ${data.volunteer.en} arrived`);
      announce(LINES.volunteerArrived(data.volunteer));
    } else if (type === 'ambulance_arrived') {
      log('arrived', 'ایمبولینس پہنچ گئی', 'Ambulance arrived on scene');
      interrupt();
      stopListening();
      S.ticket++;
      S.thinking = false;
      S.queue = [];
      put({ phase: 'handover', metronome: false, cameraOpen: false, quick: [] });
      say(LINES.ambulanceArrived);
    } else if (type === 'transport_started') {
      log('hospital', `مریض ${data.hospital.name} کی طرف روانہ`, `Patient on the way to ${data.hospital.name}`);
    } else if (type === 'hospital_reached') {
      log('hospital', `مریض ${data.hospital.name} پہنچ گیا`, `Patient reached ${data.hospital.name}`);
    }
  }

  // ------------------------------------------------------------- lifecycle
  function start(presetId) {
    unlockSpeech();
    unlockAudio();
    S.queue = [];
    S.history = [];
    S.silent = 0;
    S.heardAnything = false;
    S.pendingCamera = false;
    S.pendingStep = false;
    S.awaitingOffer = false;
    S.offered = false;
    S.offeredAt = null;
    S.known = {};
    S.askedAgain = false;
    S.ticket++;
    put({ ...INITIAL, phase: 'active', startedAt: Date.now(), muted: S.ui.muted, micDenied: S.ui.micDenied, log: [] });
    log('start', 'رہبر سے رابطہ شروع', 'Session with Rahbar started');
    if (presetId && PROTOCOLS[presetId]) {
      S.heardAnything = true;
      const p = PROTOCOLS[presetId];
      log('user', p.chip.ur, p.chip.en);
      startProtocol(presetId, `The user tapped: ${p.title.en}`);
    } else {
      say(LINES.greet);
    }
  }

  function end() {
    interrupt();
    S.queue = [];
    stopListening();
    S.ticket++;
    S.thinking = false;
    S.pendingCamera = false;
    S.pendingStep = false;
    S.awaitingOffer = false;
    put({ ...INITIAL, muted: S.ui.muted, micDenied: S.ui.micDenied });
    S.dispatch.reset();
  }

  function tapMic() {
    if (!active()) return;
    if (S.ui.mode === 'listening') { stopListening(); return put({ mode: 'idle' }); }
    interrupt();
    S.silent = 0;
    startListening();
  }

  function tapQuick(q) {
    if (q.nav) return nav(q.nav);
    if (q.answer) return answerBreathing(q.answer);
    handleUser(S.lang === 'en' ? q.en : q.ur);
  }

  function toggleMute() {
    const muted = !S.ui.muted;
    put({ muted });
    if (muted && S.speaking) {
      stopSpeaking();
      S.speaking = false;
      pump();
    }
  }

  return {
    onEvent,
    dispose: () => { interrupt(); stopListening(); },
    api: {
      start, end, tapMic, tapQuick, nav, escalate, toggleMute,
      send: handleUser,
      pick: (id) => {
        const p = PROTOCOLS[id];
        if (!p || !active()) return;
        S.heardAnything = true;
        log('user', p.chip.ur, p.chip.en);
        startProtocol(id, `The user tapped: ${p.title.en}`);
      },
      answerBreathing,
      openCamera: () => openCamera(false),
      closeCamera,
      submitPhoto,
      callAmbulance: () => answerOffer(true),
      answerOffer,
      recallAmbulance,
      setMetronome: (on) => put({ metronome: on }),
    },
  };
}

/**
 * The agent: owns the conversation loop (listen -> decide -> act -> speak) and
 * turns decisions into app actions (SOS broadcast, volunteer alert, guide,
 * camera, metronome).
 */
export function useAgent({ lang, dispatch, eventsRef }) {
  const [ui, setUi] = useState(INITIAL);
  const S = useRef(null);
  S.current ??= {
    ui: { ...INITIAL }, queue: [], history: [], known: {}, speaking: false, thinking: false, silent: 0, ticket: 0, stopListen: null,
    pendingCamera: false, pendingStep: false, awaitingOffer: false, offered: false, offeredAt: null, heardAnything: false,
  };
  S.current.lang = lang;
  S.current.dispatch = dispatch;

  const ctl = useMemo(() => createController(S.current, setUi), []);
  useEffect(() => {
    eventsRef.current = ctl.onEvent;
    return () => ctl.dispose();
  }, [ctl, eventsRef]);

  return { ...ui, ...ctl.api, sttSupported };
}
