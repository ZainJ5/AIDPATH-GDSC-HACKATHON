import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Ambulance, Camera, ChevronDown, Eye, Hospital, Keyboard, Mic, MicOff, Send, Share2, Siren,
  Sparkles, Square, Undo2, User, Users, Volume2, VolumeX, BookOpen, CheckCircle2, Play, X,
} from 'lucide-react';
import GuideCard from './GuideCard.jsx';
import { ProblemChips, CallRow } from './Hero.jsx';
import { onVoicesChanged, voicePlan } from '../speech/tts.js';
import { useLang } from '../lib/i18n.jsx';
import { useDesktop, useShort } from '../lib/useMedia.js';

/** The agent's face: shows whether it is speaking, listening or thinking. */
export function Orb({ mode, size = 56 }) {
  const tone = mode === 'listening' ? 'from-safe to-safe-deep' : mode === 'thinking' ? 'from-sky to-indigo-500' : 'from-sos-soft to-sos-deep';
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      {mode === 'listening' && <span className="absolute inset-0 rounded-full bg-safe/40 animate-ring" />}
      {mode === 'thinking' && (
        <span className="absolute -inset-1 rounded-full animate-spin-slow [animation-duration:1.4s]" style={{ background: 'conic-gradient(from 0deg, transparent 0 60%, #5CC8FF)' }} />
      )}
      <span className={`relative grid h-full w-full place-items-center rounded-full bg-gradient-to-b ${tone} text-white shadow-lg`}>
        {mode === 'speaking' ? (
          <span className="flex h-1/2 items-center gap-[3px]" dir="ltr">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="h-full w-[3px] origin-center rounded-full bg-white animate-wave" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </span>
        ) : mode === 'thinking' ? (
          <Sparkles size={size * 0.4} />
        ) : (
          <Mic size={size * 0.42} strokeWidth={2.4} />
        )}
      </span>
    </span>
  );
}

function AgentBar({ agent }) {
  const { t, lang } = useLang();
  const desktop = useDesktop();
  const short = useShort();
  const { mode, caption, heard } = agent;
  // On a phone the guide card already shows the step being read, so the bar shrinks to one line.
  const slim = (!desktop || short) && Boolean(agent.guide);
  const guiding = Boolean(agent.guide);
  const status = mode === 'speaking' ? t('speaking') : mode === 'listening' ? t('listening') : mode === 'thinking' ? t('thinking') : t('tapToSpeak');
  const statusTone = mode === 'listening' ? 'text-safe' : mode === 'thinking' ? 'text-sky' : mode === 'speaking' ? 'text-sos-soft' : 'text-slate-400';
  return (
    <div className={`rounded-3xl border border-white/10 bg-gradient-to-b from-ink-700/80 to-ink-800/80 ${slim ? 'p-2.5' : 'p-4'}`}>
      <div className={`flex gap-3 ${slim ? 'items-center' : 'items-start'}`}>
        <Orb mode={mode} size={slim ? 40 : 56} />
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-bold ${statusTone}`}>
            <span className="text-slate-300">رہبر · Rahbar</span> — {status}
          </p>
          <AnimatePresence mode="wait">
            <motion.div key={caption?.ur || 'none'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <p className={`font-semibold text-white ${slim ? 'truncate text-[14px]' : `mt-0.5 text-[17px] ${guiding ? 'line-clamp-2' : 'line-clamp-4'}`}`} aria-live="polite">
                {caption ? (lang === 'en' ? caption.en : caption.ur) : '…'}
              </p>
              {caption && lang === 'ur' && caption.en && !slim && (
                <p className={`tight mt-1 text-left text-[12.5px] text-slate-400 ${guiding ? 'truncate' : 'line-clamp-2'}`} dir="ltr">{caption.en}</p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {heard && !(slim && mode !== 'listening') && (
        <div className="mt-2 flex items-start gap-2 rounded-2xl bg-black/25 px-3 py-2">
          <User size={14} className="mt-[0.6em] shrink-0 text-slate-400" />
          <p className={`text-[14.5px] ${mode === 'listening' ? 'text-safe' : 'text-slate-200'}`}>
            <span className="text-xs text-slate-500">{t('youSaid')}: </span>
            {heard}
          </p>
        </div>
      )}
    </div>
  );
}

const LOG_ICON = { start: Play, user: User, sos: Siren, assigned: Ambulance, volunteer: Users, guide: BookOpen, camera: Eye, arrived: CheckCircle2, hospital: Hospital, declined: X, recalled: Undo2 };
const LOG_TONE = { sos: 'text-sos-soft', assigned: 'text-sos-soft', volunteer: 'text-amber', guide: 'text-sky', camera: 'text-sky', arrived: 'text-safe', hospital: 'text-safe', recalled: 'text-amber' };

/** The one question the agent asks before anything is dispatched. */
function AmbulanceOffer({ onAnswer }) {
  const { t } = useLang();
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-sos/50 bg-sos/10 p-3.5 shadow-sos">
      <div className="flex items-center gap-3">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sos text-white">
          <span className="absolute inset-0 rounded-2xl bg-sos/60 animate-ring" />
          <Ambulance size={20} className="relative" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-extrabold text-white">{t('offerTitle')}</p>
          <p className="text-[12.5px] text-slate-300">{t('offerSub')}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => onAnswer(true)} className="rounded-2xl bg-sos px-3 py-3 text-[15px] font-extrabold text-white transition active:scale-[0.97]">
          {t('offerYes')}
        </button>
        <button onClick={() => onAnswer(false)} className="rounded-2xl border border-white/15 bg-ink-700 px-3 py-3 text-[15px] font-bold text-slate-100 transition active:scale-[0.97]">
          {t('offerNo')}
        </button>
      </div>
    </motion.div>
  );
}

export function ActivityLog({ log, startedAt, defaultOpen = false }) {
  const { t, pick } = useLang();
  const [open, setOpen] = useState(defaultOpen);
  const items = log.filter((l) => l.kind !== 'user');
  return (
    <div className="rounded-2xl border border-white/10 bg-ink-800/60">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3.5 py-2.5 text-start">
        <Sparkles size={14} className="text-sky" />
        <span className="flex-1 text-[13px] font-bold text-slate-200">
          {t('activity')} <span className="tight ms-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] tabular-nums">{items.length}</span>
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="space-y-1.5 px-3.5 pb-3">
              {items.map((l) => {
                const Icon = LOG_ICON[l.kind] || Sparkles;
                return (
                  <li key={l.id} className="flex items-start gap-2 text-[13px] text-slate-300">
                    <Icon size={13} className={`mt-[0.6em] shrink-0 ${LOG_TONE[l.kind] || 'text-slate-400'}`} />
                    <span className="flex-1">{pick(l)}</span>
                    <span className="tight mt-1 text-[10.5px] tabular-nums text-slate-500" dir="ltr">+{Math.max(0, Math.round((l.at - startedAt) / 1000))}s</span>
                  </li>
                );
              })}
            </div>
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dock({ agent, center }) {
  const { t, lang } = useLang();
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const inputRef = useRef(null);
  const noVoiceIn = !agent.sttSupported || agent.micDenied;
  const showInput = typing || noVoiceIn;

  useEffect(() => { if (typing) inputRef.current?.focus(); }, [typing]);
  useEffect(() => {
    if (!confirmEnd) return undefined;
    const id = setTimeout(() => setConfirmEnd(false), 3000);
    return () => clearTimeout(id);
  }, [confirmEnd]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    agent.send(text);
    setText('');
  };
  const share = () => {
    const msg = `${t('shareText')} https://maps.google.com/?q=${center[0].toFixed(5)},${center[1].toFixed(5)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };
  const listening = agent.mode === 'listening';
  const small = 'grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-ink-700 text-slate-200 transition hover:bg-ink-600 active:scale-95';

  return (
    <div className="border-t border-white/10 bg-ink-900/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 vshort:pb-[max(0.4rem,env(safe-area-inset-bottom))] vshort:pt-2">
      {noVoiceIn && <p className="mb-2 text-xs text-amber">{agent.micDenied ? t('micDenied') : t('noStt')}</p>}
      {showInput && (
        <form onSubmit={submit} className="mb-3 flex gap-2">
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('typeHere')}
            dir="auto"
            className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-ink-800 px-4 py-2.5 text-[15px] text-white placeholder:text-slate-500 focus:border-sky/60 focus:outline-none"
          />
          <button type="submit" aria-label="Send" className="grid w-12 place-items-center rounded-2xl bg-sky text-ink-950">
            <Send size={18} className={lang === 'ur' ? '-scale-x-100' : ''} />
          </button>
        </form>
      )}
      <div className="flex items-center justify-between gap-2" dir="ltr">
        <div className="flex gap-2">
          <button onClick={agent.openCamera} aria-label={t('camera')} title={t('camera')} className={small}><Camera size={19} /></button>
          <button onClick={() => setTyping((v) => !v)} aria-label={t('keyboard')} title={t('keyboard')} className={`${small} ${typing ? '!border-sky/60 !text-sky' : ''}`}><Keyboard size={19} /></button>
        </div>

        <button
          onClick={agent.tapMic}
          disabled={noVoiceIn}
          aria-label={listening ? t('listening') : t('tapToSpeak')}
          className={`relative grid h-[72px] w-[72px] vshort:h-[58px] vshort:w-[58px] ${showInput ? '' : '-mt-8 vshort:-mt-5'} place-items-center rounded-full border-4 border-ink-900 text-white shadow-lg transition active:scale-95 disabled:opacity-40 ${listening ? 'bg-safe' : 'bg-gradient-to-b from-sos-soft to-sos-deep'}`}
        >
          {listening && <span className="absolute inset-0 rounded-full bg-safe/50 animate-ring" />}
          {noVoiceIn ? <MicOff size={28} /> : listening ? <Square size={24} fill="currentColor" className="relative text-ink-950" /> : <Mic size={30} strokeWidth={2.4} className="relative" />}
        </button>

        <div className="flex gap-2">
          <button onClick={agent.toggleMute} aria-label={agent.muted ? t('unmute') : t('mute')} title={agent.muted ? t('unmute') : t('mute')} className={`${small} ${agent.muted ? '!border-amber/60 !text-amber' : ''}`}>
            {agent.muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
          <button onClick={share} aria-label={t('shareLoc')} title={t('shareLoc')} className={small}><Share2 size={18} /></button>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 vshort:mt-1">
        {/* The step's own buttons can scroll out of view; this one never does. */}
        {agent.guide && !agent.guide.done && agent.quick[0]?.nav ? (
          <button onClick={() => agent.nav('next')} className="rounded-full bg-white px-4 py-1.5 text-[13px] font-extrabold text-ink-950 transition active:scale-95">
            {t('next')}
          </button>
        ) : (
          <p className="text-[11.5px] text-slate-500">{agent.guide ? t('sayHint') : t('whatHappened')}</p>
        )}
        <button
          onClick={() => (confirmEnd ? agent.end() : setConfirmEnd(true))}
          className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${confirmEnd ? 'bg-sos text-white' : 'text-slate-400 hover:text-white'}`}
        >
          {confirmEnd ? t('confirmEnd') : t('endSession')}
        </button>
      </div>
    </div>
  );
}

/** Everything the user sees while talking to the agent. */
export default function Session({ agent, sosIdle, center }) {
  const { t, pick, lang } = useLang();
  const scroller = useRef(null);
  const [plan, setPlan] = useState(() => voicePlan(lang));
  useEffect(() => {
    setPlan(voicePlan(lang));
    return onVoicesChanged(() => setPlan(voicePlan(lang)));
  }, [lang]);
  useEffect(() => { scroller.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, [agent.guide?.id, agent.guide?.step]);

  // Step buttons already cover next/repeat and yes/no; only show free-form suggestions here.
  const replies = agent.quick.filter((q) => !q.nav && !q.answer);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-10 pt-1 thin-scroll">
        <AgentBar agent={agent} />

        {plan.kind === 'none' && !agent.muted && <p className="rounded-2xl bg-amber/10 px-3.5 py-2 text-xs text-amber">{t('noVoice')}</p>}

        {sosIdle && (agent.offer === 'pending' ? (
          <AmbulanceOffer onAnswer={agent.answerOffer} />
        ) : (
          <button
            onClick={agent.callAmbulance}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sos/60 bg-sos/10 px-4 py-2.5 text-[14.5px] font-extrabold text-sos-soft transition hover:bg-sos/20 active:scale-[0.98]"
          >
            <Siren size={17} /> {t('callAmbulance')}
          </button>
        ))}

        {agent.guide ? (
          <GuideCard
            guide={agent.guide}
            ctx={agent.ctx}
            metronome={agent.metronome}
            onNav={agent.nav}
            onAnswer={agent.answerBreathing}
            onEscalate={agent.escalate}
            onMetronome={agent.setMetronome}
          />
        ) : (
          <div className="space-y-2 rounded-3xl border border-white/10 bg-ink-800/60 p-4">
            <p className="text-xs font-semibold text-slate-400">{t('orPick')}</p>
            <ProblemChips compact onPick={agent.pick} />
          </div>
        )}

        {replies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {replies.map((q) => (
              <button key={q.ur} onClick={() => agent.tapQuick(q)} className="rounded-full border border-sky/40 bg-sky/10 px-3.5 py-1.5 text-[14px] font-semibold text-sky transition hover:bg-sky/20">
                {pick(q)}
              </button>
            ))}
          </div>
        )}

        <ActivityLog log={agent.log} startedAt={agent.startedAt} />
        <CallRow />
      </div>
      <Dock agent={agent} center={center} />
    </div>
  );
}
