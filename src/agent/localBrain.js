// On-device brain: instant keyword triage and scripted lines. It answers in
// milliseconds, needs no network, and is the fallback whenever the language
// model is slow or unreachable. It is deliberately conservative: anything it is
// unsure about is left to the model, and "not breathing" alone goes through the
// collapse check rather than straight to CPR.
import { has, hasWord, norm, wordCount } from './text.js';

const UNCONSCIOUS = ['بے ہوش', 'بیہوش', 'بےہوش', 'ہوش نہیں', 'ہوش میں نہیں', 'جواب نہیں دے', 'اٹھ نہیں رہ', 'ہل نہیں رہ', 'آنکہیں نہیں کہول', 'اچانک گر', 'unconscious', 'unresponsive', 'collapsed', 'passed out', 'not responding', 'fainted', 'behosh', 'hosh nahi'];
const BREATHING = ['سانس چل رہی', 'سانس چل رہا', 'سانس لے رہ', 'سانس آ رہی', 'سانس ہے', 'is breathing', 'still breathing', 'are breathing', 'saans chal', 'sans chal', 'saans le rah', 'sans le rah'];
const AWAKE = ['ہوش میں ہے', 'ہوش میں ہیں', 'ہوش میں ہوں', 'بات کر رہ', 'بول رہ', 'جاگ رہ', 'awake', 'conscious', 'talking', 'hosh mein hai', 'baat kar rah'];
const NOT_BREATHING = ['سانس نہیں', 'سانس نہی', 'سانس بند', 'سانس رک', 'دہڑکن نہیں', 'دہڑکن بند', 'دل بند', 'نبض نہیں', 'not breathing', 'no breathing', 'stopped breathing', 'no pulse', 'saans nahi', 'sans nahi', 'saans band', 'sans band', 'saans ruk'];

const RULES = [
  ['electric_shock', ['کرنٹ', 'بجلی کا جہٹکا', 'بجلی لگ', 'ننگی تار', 'electric', 'electrocuted', 'current lag', 'karant']],
  ['drowning', ['ڈوب', 'پانی میں گر', 'نہر میں گر', 'دریا میں گر', 'drowning', 'drowned', 'doob']],
  ['road_accident', ['حادثہ', 'ایکسیڈنٹ', 'ایکسیڈینٹ', 'ٹکر', 'گاڑی نے مار', 'بائیک سے گر', 'موٹر سائیکل سے گر', 'accident', 'crash', 'takkar', 'hadsa']],
  ['choking', ['گلے میں', 'حلق میں', 'پہنس', 'دم گہٹ', 'اٹک گیا', 'اٹک گئی', 'choking', 'choke', 'gale mein', 'phans gaya', 'dam ghut']],
  ['heart_attack', ['دل کا دورہ', 'ہارٹ اٹیک', 'سینے میں درد', 'سینے میں شدید', 'چہاتی میں درد', 'دل میں درد', 'heart attack', 'chest pain', 'seene mein dard', 'dil ka dora']],
  ['stroke', ['فالج', 'لقوہ', 'منہ ٹیڑہا', 'چہرہ ٹیڑہا', 'چہرہ لٹک', 'زبان لڑکہڑا', 'stroke', 'falij', 'paralysis']],
  ['seizure', ['مرگی', 'جہٹکے', 'دورہ پڑ', 'جہاگ', 'seizure', 'fits', 'convulsion', 'mirgi', 'jhatke']],
  ['snake_bite', ['سانپ', 'ڈس لیا', 'snake', 'saanp', 'sanp']],
  ['bleeding', ['خون', 'بلیڈنگ', 'کٹ گیا', 'کٹ گئی', 'کٹ لگ', 'چاقو', 'گولی لگ', 'bleeding', 'blood', 'khoon', 'khun']],
  ['burn', ['جل گ', 'جلن', 'جہلس', 'آگ لگ', 'گرم پانی', 'گرم چائے', 'گرم تیل', 'تیزاب', 'burn', 'burnt', 'burned', 'scald', 'jal gaya', 'jal gayi', 'jal gaye']],
  ['fracture', ['ہڈی', 'ٹوٹ گ', 'فریکچر', 'موچ', 'چہت سے گر', 'سیڑہی', 'fracture', 'broken bone', 'haddi', 'moch', 'sprain']],
  ['heatstroke', ['لو لگ', 'گرمی لگ', 'گرمی سے', 'دہوپ میں', 'ہیٹ اسٹروک', 'heat stroke', 'heatstroke', 'loo lag']],
];

/** Returns a protocol id when the text clearly names an emergency, else null. */
export function triage(raw) {
  const t = norm(raw);
  const unconscious = has(t, UNCONSCIOUS);
  const notBreathing = has(t, NOT_BREATHING);
  // Hazards that change how you approach the casualty come first.
  for (const id of ['electric_shock', 'drowning', 'road_accident']) {
    if (has(t, RULES.find((r) => r[0] === id)[1])) return id;
  }
  if (!unconscious && has(t, RULES.find((r) => r[0] === 'choking')[1])) return 'choking';
  if (unconscious && notBreathing) return 'cpr';
  // Already told us they are breathing: no need to ask, go straight to the recovery position.
  if (unconscious && has(t, BREATHING)) return 'recovery';
  if (unconscious || notBreathing || has(t, ['cpr', 'سی پی آر'])) return 'collapse';
  for (const [id, words] of RULES) if (has(t, words)) return id;
  return null;
}

/** What the caller already said about the casualty's state, so we never ask for it again. */
export function vitals(raw) {
  const t = norm(raw);
  const notBreathing = has(t, NOT_BREATHING);
  const unconscious = has(t, UNCONSCIOUS);
  return {
    breathing: notBreathing ? 'no' : has(t, BREATHING) ? 'yes' : null,
    awake: unconscious ? 'no' : has(t, AWAKE) ? 'yes' : null,
  };
}

/** 'next' | 'prev' | 'repeat' | null — only for short utterances. */
export function navCommand(raw) {
  const t = norm(raw);
  if (t.trim().split(' ').length > 5) return null;
  if (has(t, ['دوبارہ', 'پہر سے', 'پہر بتا', 'سمجہ نہیں', 'repeat', 'again', 'dobara', 'phir se'])) return 'repeat';
  if (has(t, ['پچہلا', 'پیچہے', 'واپس', 'back', 'previous', 'peeche', 'pichla'])) return 'prev';
  if (has(t, ['اگلا', 'اگلے', 'آگے', 'ہو گیا', 'ہوگیا', 'کر لیا', 'کرلیا', 'کر دیا', 'کردیا', 'ٹہیک ہے', 'next', 'done', 'ok', 'okay', 'agla', 'aage', 'ho gaya', 'theek hai'])) return 'next';
  return null;
}

/** For the "are they breathing?" question: 'yes' | 'no' | 'unsure' | null. */
export function breathingAnswer(raw) {
  const t = norm(raw);
  // "I don't know" contains "نہیں" but is not a "no".
  if (has(t, ['پتہ نہیں', 'پتا نہیں', 'معلوم نہیں', 'سمجہ نہیں', 'not sure', 'pata nahi', 'maloom nahi', 'don t know', 'dont know', 'no idea'])) return 'unsure';
  if (has(t, ['نہیں', 'نہی', 'بند', 'رک گئی', 'رک گیا', 'no', 'not', 'nahi', 'nahin'])) return 'no';
  if (has(t, ['ہاں', 'جی', 'چل رہی', 'لے رہا', 'لے رہی', 'لے رہے', 'آ رہی', 'yes', 'yeah', 'haan', 'han', 'ji', 'breathing'])) return 'yes';
  return null;
}

const AMBULANCE = ['ایمبولینس', 'ایمبولنس', 'ایمبولینسز', 'ریسکیو', 'ambulance', 'ambulances', 'rescue', '1122', 'sos'];
const SEND = ['بھیج', 'بلا', 'بلوا', 'منگوا', 'چاہیے', 'چاہئے', 'ضرورت ہے', 'جلدی', 'کال کر', 'send', 'call', 'need', 'want', 'get', 'please', 'bhej', 'bhejo', 'bula', 'bulao', 'chahiye', 'mangwa'];
// Deliberately no bare "stop" / "روک": "I cannot stop the bleeding, send an ambulance" must never recall one.
const RECALL = ['واپس', 'کینسل', 'منسوخ', 'نہیں چاہیے', 'نہیں چاہئے', 'ضرورت نہیں', 'مت بھیج', 'نہ بھیج', 'نہ بلا', 'مت بلا', 'رہنے دو', 'رہنے دیں', 'cancel', 'return', 'recall', 'back', 'send it back', 'send back', 'go back', 'turn back', 'not needed', 'no need', 'don t need', 'dont need', 'do not need', 'don t send', 'dont send', 'do not send', 'wapas', 'wapis', 'nahi chahiye', 'zaroorat nahi', 'mat bhej'];
// Unmistakable even without the word "ambulance".
const RECALL_ALONE = ['ایمبولینس روک', 'ایمبولینس کو روک', 'stop the ambulance', 'stop ambulance', 'ambulance rok', 'واپس بھیج', 'واپس بلا', 'واپس کر دو', 'واپس کر دیں', 'کینسل کر', 'منسوخ کر', 'cancel it', 'cancel sos', 'cancel the sos', 'send it back', 'send them back', 'call it off', 'wapas bhej', 'wapis bhej', 'cancel kar'];

/** "Send the ambulance back" / "we do not need it any more". */
export function wantsRecall(raw) {
  const t = norm(raw);
  return has(t, RECALL_ALONE) || (has(t, AMBULANCE) && has(t, RECALL));
}

/** An explicit request for an ambulance (not just a question that mentions one). */
export function wantsAmbulance(raw) {
  const t = norm(raw);
  if (!has(t, AMBULANCE) || wantsRecall(raw)) return false;
  return has(t, SEND) || wordCount(t) <= 2;
}

const NO = ['نہیں', 'نہی', 'نہ', 'مت', 'جی نہیں', 'ضرورت نہیں', 'رہنے دو', 'رہنے دیں', 'ابھی نہیں', 'no', 'nope', 'not now', 'not yet', 'no need', 'don t', 'dont', 'do not', 'nahi', 'nahin', 'na', 'mat', 'rehne do'];
const YES = ['ہاں', 'جی', 'جی ہاں', 'ہاں جی', 'بالکل', 'ضرور', 'ٹھیک ہے', 'بھیج دو', 'بھیج دیں', 'بھیجو', 'بھیجیں', 'بلا لو', 'بلا لیں', 'بلاؤ', 'بلائیں', 'جلدی', 'yes', 'yeah', 'yep', 'yup', 'ok', 'okay', 'sure', 'please', 'send', 'send it', 'do it', 'haan', 'han', 'ji', 'jee', 'bilkul', 'zaroor', 'theek hai', 'bhej do', 'bhejo', 'bula lo', 'bulao'];

/**
 * Answer to "shall I send an ambulance?": 'yes' | 'no' | null.
 * A short reply counts wherever the word is; a long one only if it opens with it
 * ("نہیں، ابھی رہنے دیں، ہم خود لے جائیں گے").
 */
export function yesNo(raw) {
  const t = norm(raw);
  const scope = wordCount(t) > 6 ? ` ${t.trim().split(' ').slice(0, 2).join(' ')} ` : t;
  if (hasWord(scope, NO)) return 'no';
  if (hasWord(scope, YES)) return 'yes';
  return null;
}

const WHEN = ['کب آئے', 'کب تک', 'کب پہنچ', 'کتنی دیر', 'کتنا وقت', 'کتنا ٹائم', 'کتنے منٹ', 'کہاں ہے', 'کہاں تک', 'کہاں پہنچ', 'how long', 'when will', 'when is', 'how far', 'how many minutes', 'where is', 'eta', 'kab aaye', 'kab tak', 'kab pohanch', 'kitni der', 'kitna time', 'kitne minute', 'kahan hai'];

/** "When will the ambulance get here?" — answered from the live figure, never guessed. */
export function asksEta(raw) {
  const t = norm(raw);
  return has(t, AMBULANCE) && has(t, WHEN);
}

export const wantsCamera = (raw) =>
  has(norm(raw), ['کیمرہ', 'کیمرا', 'تصویر', 'دکہا دوں', 'دکہاتا', 'دکہاتی', 'دکہا رہا', 'دکہا رہی', 'camera', 'photo', 'picture']);

// ---------------------------------------------------------------- lines
// ur = shown and spoken with an Urdu voice, hi = same words for a Hindi voice,
// en = English mode / caption.
const L = (ur, hi, en) => ({ ur, hi, en });

/** Two lines spoken as one. */
export const join = (...lines) => {
  const l = lines.filter(Boolean);
  if (l.length < 2) return l[0] || null;
  return { ur: l.map((x) => x.ur).join(' '), hi: l.map((x) => x.hi).join(' '), en: l.map((x) => x.en).join(' ') };
};

export const LINES = {
  // Kept to a breath: in an emergency the caller must be able to talk at once.
  greet: L('جی، بتائیں کیا ہوا ہے؟', 'जी, बताएं क्या हुआ है?', 'Tell me, what happened?'),
  ok: L('ٹھیک ہے۔', 'ठीक है।', 'Okay.'),
  offer: L('کیا ایمبولینس بھیج دوں؟', 'क्या एम्बुलेंस भेज दूं?', 'Shall I send an ambulance?'),
  offerSent: L(
    'ٹھیک ہے، تمام ایمبولینس سروسز کو پیغام بھیج دیا ہے۔',
    'ठीक है, तमाम एम्बुलेंस सर्विसेज़ को पैग़ाम भेज दिया है।',
    'Okay, I have alerted every ambulance service.',
  ),
  offerDeclined: L(
    'ٹھیک ہے، ایمبولینس نہیں بھیج رہے۔ ضرورت پڑے تو بس کہہ دیں۔',
    'ठीक है, एम्बुलेंस नहीं भेज रहे। ज़रूरत पड़े तो बस कह दें।',
    'Okay, no ambulance for now. Just say so if you need one.',
  ),
  offerNoAnswer: L(
    'جواب نہیں ملا، اس لیے احتیاطاً ایمبولینس بلا لی ہے۔',
    'जवाब नहीं मिला, इसलिए एहतियातन एम्बुलेंस बुला ली है।',
    'I got no answer, so to be safe I have called an ambulance.',
  ),
  sosSent: L(
    'تمام ایمبولینس سروسز کو آپ کی جگہ کے ساتھ پیغام بھیج دیا ہے۔',
    'तमाम एम्बुलेंस सर्विसेज़ को आपकी जगह के साथ पैग़ाम भेज दिया है।',
    'I have sent your location to every ambulance service.',
  ),
  recalled: L(
    'ٹھیک ہے، ایمبولینس واپس بھیج دی ہے۔ دوبارہ ضرورت ہو تو بتا دیں۔',
    'ठीक है, एम्बुलेंस वापस भेज दी है। दोबारा ज़रूरत हो तो बता दें।',
    'Okay, I have sent the ambulance back. Tell me if you need it again.',
  ),
  recallTooLate: L(
    'ایمبولینس پہنچ چکی ہے، اب واپس نہیں بھیجی جا سکتی۔',
    'एम्बुलेंस पहुंच चुकी है, अब वापस नहीं भेजी जा सकती।',
    'The ambulance is already here, so it cannot be sent back now.',
  ),
  finding: L(
    'سروسز جواب دے رہی ہیں۔ ایمبولینس نکلتے ہی وقت بتا دیا جائے گا۔',
    'सर्विसेज़ जवाब दे रही हैं। एम्बुलेंस निकलते ही वक़्त बता दिया जाएगा।',
    'The services are answering now. You will hear the arrival time as soon as one sets off.',
  ),
  alreadyHere: L('ایمبولینس پہنچ چکی ہے۔', 'एम्बुलेंस पहुंच चुकी है।', 'The ambulance is already here.'),
  recallNothing: L(
    'ابھی کوئی ایمبولینس نہیں بلائی گئی۔',
    'अभी कोई एम्बुलेंस नहीं बुलाई गई।',
    'No ambulance has been called yet.',
  ),
  silence: L(
    'آواز نہیں آئی۔ دوبارہ بولیں، یا نیچے سے مسئلہ چُن لیں۔',
    'आवाज़ नहीं आई। दोबारा बोलें, या नीचे से मसला चुन लें।',
    'I could not hear you. Say it again, or pick the problem below.',
  ),
  notUnderstood: L(
    'معاف کیجیے، سمجھ نہیں آیا۔ ایک بار پھر بتائیں، یا نیچے سے مسئلہ چُن لیں۔',
    'माफ़ कीजिए, समझ नहीं आया। एक बार फिर बताएं, या नीचे से मसला चुन लें।',
    'Sorry, I did not catch that. Tell me once more, or pick the problem below.',
  ),
  offline: L(
    'انٹرنیٹ کمزور ہے، مگر میں آپ کے ساتھ ہوں۔ نیچے سے مسئلہ چن لیں یا ایک بار پھر بتائیں۔',
    'इंटरनेट कमज़ोर है, मगर मैं आपके साथ हूं। नीचे से मसला चुन लें या एक बार फिर बताएं।',
    'The connection is weak, but I am still with you. Pick the problem below or tell me once more.',
  ),
  cameraOpen: L(
    'کیمرہ کھل رہا ہے۔ مجھے مریض یا زخم دکھائیں۔',
    'कैमरा खुल रहा है। मुझे मरीज़ या ज़ख़्म दिखाएं।',
    'Opening the camera. Show me the person or the injury.',
  ),
  cameraFail: L(
    'تصویر صاف نہیں آئی۔ براہِ کرم بول کر بتائیں کہ کیا نظر آ رہا ہے۔',
    'तस्वीर साफ़ नहीं आई। बराहे करम बोलकर बताएं कि क्या नज़र आ रहा है।',
    'I could not see the picture clearly. Please tell me what you can see.',
  ),
  guideEnd: L(
    'آپ نے سب قدم پورے کر لیے، شاباش۔ ساتھ رہیں، اور کچھ بدلے تو فوراً مجھے بتائیں۔',
    'आपने सब क़दम पूरे कर लिए, शाबाश। साथ रहें, और कुछ बदले तो फ़ौरन मुझे बताएं।',
    'You have done every step, well done. Stay close, and tell me straight away if anything changes.',
  ),
  breathingYes: L(
    'اچھی بات ہے، سانس چل رہی ہے۔ اب انہیں کروٹ پر لٹانا ہے۔',
    'अच्छी बात है, सांस चल रही है। अब उन्हें करवट पर लिटाना है।',
    'Good, they are breathing. Now we roll them onto their side.',
  ),
  breathingNo: L(
    'ٹھیک ہے، گھبرائیں نہیں۔ فوراً سینہ دبانا شروع کرنا ہے۔',
    'ठीक है, घबराएं नहीं। फ़ौरन सीना दबाना शुरू करना है।',
    'Okay, stay calm. We must start chest compressions now.',
  ),
  breathingUnclear: L(
    'مجھے صرف یہ بتائیں: سانس چل رہی ہے — ہاں یا نہیں؟',
    'मुझे सिर्फ़ ये बताएं: सांस चल रही है, हां या नहीं?',
    'Just tell me: are they breathing — yes or no?',
  ),
  escalate: L(
    'ٹھیک ہے۔ فوراً ان کا ہوش اور سانس چیک کرتے ہیں۔',
    'ठीक है। फ़ौरन उनका होश और सांस चेक करते हैं।',
    'Okay. Let us check their response and breathing right now.',
  ),
  ambulanceArrived: L(
    'ایمبولینس پہنچ گئی ہے۔ آپ نے بہت ہمت دکھائی۔ اب مریض کو عملے کے حوالے کر دیں۔',
    'एम्बुलेंस पहुंच गई है। आपने बहुत हिम्मत दिखाई। अब मरीज़ को अमले के हवाले कर दें।',
    'The ambulance has arrived. You did really well. Hand the patient over to the crew now.',
  ),
  // min is the same whole-minute figure the screen shows at the moment this is spoken.
  assigned: (svc, min) => L(
    `${svc.ur} کی ایمبولینس روانہ ہے۔ تقریباً ${min} منٹ میں پہنچ جائے گی۔`,
    `${svc.hi} की एम्बुलेंस रवाना है। तक़रीबन ${min} मिनट में पहुंच जाएगी।`,
    `An ambulance from ${svc.en} is on its way. It will reach you in about ${min} minute${min === 1 ? '' : 's'}.`,
  ),
  volunteerComing: (v) => L(
    `قریب سے رضاکار ${v.ur} بھی مدد کے لیے آ رہے ہیں۔`,
    `क़रीब से रज़ाकार ${v.hi} भी मदद के लिए आ रहे हैं।`,
    `A nearby volunteer, ${v.en}, is also coming to help.`,
  ),
  volunteerArrived: (v) => L(
    `رضاکار ${v.ur} پہنچ گئے ہیں۔ ان کی مدد لیں۔`,
    `रज़ाकार ${v.hi} पहुंच गए हैं। उनकी मदद लें।`,
    `Volunteer ${v.en} has arrived. Let them help you.`,
  ),
};

export const QUICK = {
  nav: [
    { ur: 'ہو گیا، اگلا قدم', en: 'Done, next step', nav: 'next' },
    { ur: 'دوبارہ بتائیں', en: 'Say it again', nav: 'repeat' },
  ],
  breathing: [
    { ur: 'ہاں، سانس چل رہی ہے', en: 'Yes, breathing', answer: 'yes' },
    { ur: 'نہیں، سانس نہیں چل رہی', en: 'No, not breathing', answer: 'no' },
  ],
};
