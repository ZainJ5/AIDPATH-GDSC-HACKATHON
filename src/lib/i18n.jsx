import { createContext, useContext } from 'react';

const STR = {
  brandTag: { ur: 'ایمرجنسی میں آپ کا رہبر', en: 'Your guide in an emergency' },
  heroTitle: { ur: 'ایمرجنسی؟ گھبرائیں نہیں۔', en: 'Emergency? Stay calm.' },
  heroSub: {
    ur: 'بٹن دبائیں اور بتائیں کیا ہوا۔ رہبر آپ کے کہنے پر قریب ترین ایمبولینس بلائے گا اور اس کے پہنچنے تک بتاتا رہے گا کہ کیا کرنا ہے۔',
    en: 'Tap the button and say what happened. Rahbar sends the nearest ambulance when you say so and tells you exactly what to do until it arrives.',
  },
  sosLabel: { ur: 'مدد', en: 'HELP' },
  sosHint: { ur: 'دبائیں اور بولیں', en: 'Tap and speak' },
  orPick: { ur: 'یا مسئلہ چُنیں', en: 'Or pick the problem' },
  callDirect: { ur: 'براہِ راست کال', en: 'Call directly' },
  nearby: { ur: 'آپ کے قریب', en: 'Near you' },
  ambulances: { ur: 'ایمبولینس', en: 'ambulances' },
  volunteers: { ur: 'رضاکار', en: 'volunteers' },
  hospitals: { ur: 'ہسپتال', en: 'hospitals' },
  demoBadge: { ur: 'ڈیمو — فرضی نیٹ ورک', en: 'Demo — simulated network' },
  demoNote: {
    ur: 'نقشے پر ایمبولینس اور رضاکار فرضی ہیں۔ اصل ایمرجنسی میں 1122 پر کال کریں۔',
    en: 'Ambulances and volunteers on this map are simulated. In a real emergency call 1122.',
  },
  simSpeed: { ur: 'رفتار', en: 'Sim speed' },
  replayTour: { ur: 'رہنمائی دوبارہ دیکھیں', en: 'Replay the tour' },
  credits: { ur: 'تصاویر کے حوالے', en: 'Image credits' },
  locating: { ur: 'لوکیشن معلوم کی جا رہی ہے…', en: 'Finding your location…' },
  approxLoc: { ur: 'لوکیشن کی اجازت نہیں ملی — ڈیمو لوکیشن', en: 'Location not shared — using a demo location' },
  recenter: { ur: 'نقشہ درست کریں', en: 'Recenter' },

  // agent states
  speaking: { ur: 'رہبر بول رہا ہے', en: 'Rahbar is speaking' },
  listening: { ur: 'سن رہا ہوں — بولیے', en: 'Listening — go ahead' },
  thinking: { ur: 'سمجھ رہا ہوں…', en: 'Thinking…' },
  tapToSpeak: { ur: 'بولنے کے لیے مائیک دبائیں', en: 'Tap the mic to speak' },
  youSaid: { ur: 'آپ نے کہا', en: 'You said' },
  micDenied: { ur: 'مائیک کی اجازت نہیں ملی۔ نیچے لکھ کر یا بٹن دبا کر بتائیں۔', en: 'Microphone blocked. Type below or use the buttons.' },
  noStt: { ur: 'اس براؤزر میں آواز کی پہچان نہیں ہے۔ لکھ کر یا بٹن دبا کر بتائیں۔ (Chrome یا Edge بہتر ہے)', en: 'This browser has no speech recognition. Type or tap instead. (Chrome or Edge work best)' },
  noVoice: { ur: 'اس آلے میں اردو آواز نہیں ملی — ہدایات اسکرین پر پڑھیں۔', en: 'No Urdu voice on this device — read the instructions on screen.' },
  typeHere: { ur: 'یہاں لکھیں…', en: 'Type here…' },
  sayHint: { ur: 'کہیں: «اگلا» · «دوبارہ» · «پیچھے»', en: 'Say: “next” · “repeat” · “back”' },
  whatHappened: { ur: 'کیا ہوا ہے؟ بولیں یا چُنیں', en: 'What happened? Speak or pick' },
  callAmbulance: { ur: 'ایمبولینس بلائیں', en: 'Call an ambulance' },
  offerTitle: { ur: 'کیا ایمبولینس بھیج دوں؟', en: 'Shall I send an ambulance?' },
  offerSub: { ur: 'ہاں کہیں تو قریب کی تمام سروسز کو ایک ساتھ پیغام جائے گا', en: 'Say yes and every nearby service is alerted at once' },
  offerYes: { ur: 'ہاں، بھیج دیں', en: 'Yes, send it' },
  offerNo: { ur: 'نہیں، ضرورت نہیں', en: 'No, not needed' },
  endSession: { ur: 'ختم کریں', en: 'End' },
  confirmEnd: { ur: 'واقعی ختم کریں؟', en: 'Really end?' },
  camera: { ur: 'کیمرہ', en: 'Camera' },
  keyboard: { ur: 'لکھیں', en: 'Type' },
  mute: { ur: 'آواز بند', en: 'Mute' },
  unmute: { ur: 'آواز کھولیں', en: 'Unmute' },
  shareLoc: { ur: 'گھر والوں کو لوکیشن بھیجیں', en: 'Share location with family' },
  shareText: { ur: 'ایمرجنسی! مجھے مدد چاہیے۔ میری لوکیشن:', en: 'Emergency! I need help. My location:' },

  // guide
  step: { ur: 'قدم', en: 'Step' },
  of: { ur: 'میں سے', en: 'of' },
  next: { ur: 'ہو گیا — اگلا قدم', en: 'Done — next step' },
  prev: { ur: 'پچھلا', en: 'Back' },
  repeat: { ur: 'دوبارہ سنیں', en: 'Hear again' },
  donts: { ur: 'یہ ہرگز نہ کریں', en: 'Never do this' },
  allDone: { ur: 'سب قدم مکمل', en: 'All steps done' },
  keepGoing: { ur: 'دباتے رہیں', en: 'Keep pushing' },
  collapsed: { ur: 'مریض بے ہوش ہو گیا؟', en: 'Did they become unresponsive?' },
  yesBreathing: { ur: 'ہاں، سانس چل رہی ہے', en: 'Yes, breathing' },
  noBreathing: { ur: 'نہیں، سانس نہیں', en: 'No, not breathing' },
  beat: { ur: 'تال کے ساتھ دبائیں', en: 'Push on the beat' },
  perMin: { ur: 'فی منٹ', en: 'per min' },
  pushes: { ur: 'بار دبایا', en: 'pushes' },
  timeLeft: { ur: 'باقی وقت', en: 'Time left' },
  timeUp: { ur: 'وقت پورا', en: 'Time is up' },

  // dispatch
  broadcasting: { ur: 'تمام سروسز کو SOS بھیجا جا رہا ہے', en: 'Broadcasting SOS to every service' },
  st_sent: { ur: 'بھیج دیا', en: 'Sent' },
  st_accepted: { ur: 'قبول', en: 'Accepted' },
  st_busy: { ur: 'مصروف', en: 'Busy' },
  st_assigned: { ur: 'روانہ', en: 'Dispatched' },
  st_standby: { ur: 'اسٹینڈ بائی', en: 'Standby' },
  enroute: { ur: 'ایمبولینس آ رہی ہے', en: 'Ambulance on the way' },
  arrivesIn: { ur: 'پہنچنے میں', en: 'Arrives in' },
  minShort: { ur: 'منٹ', en: 'min' },
  recall: { ur: 'واپس بھیجیں', en: 'Send back' },
  recallConfirm: { ur: 'واقعی واپس بھیجیں؟', en: 'Really send back?' },
  recallHint: { ur: 'ضرورت نہیں رہی؟ کہیں «ایمبولینس واپس بھیج دو»', en: 'Not needed any more? Say “send the ambulance back”' },
  recalled: { ur: 'ایمبولینس واپس بھیج دی گئی', en: 'Ambulance sent back' },
  recalledSub: { ur: 'تمام سروسز کو اطلاع دے دی گئی', en: 'Every service has been told' },
  arrived: { ur: 'ایمبولینس پہنچ گئی', en: 'Ambulance has arrived' },
  transport: { ur: 'ہسپتال کی طرف روانہ', en: 'Heading to hospital' },
  delivered: { ur: 'مریض ہسپتال پہنچ گیا', en: 'Patient reached hospital' },
  crew: { ur: 'عملہ', en: 'Crew' },
  volNotified: { ur: 'قریبی رضاکاروں کو اطلاع دی جا رہی ہے…', en: 'Alerting nearby volunteers…' },
  volComing: { ur: 'رضاکار آ رہے ہیں', en: 'Volunteer on the way' },
  volHere: { ur: 'رضاکار پہنچ گئے', en: 'Volunteer is here' },
  briefSent: { ur: 'عملے کو بھیجی گئی تفصیل', en: 'Brief sent to the crew' },
  fastest: { ur: 'سب سے تیز', en: 'Fastest' },

  // activity
  activity: { ur: 'رہبر نے کیا کیا', en: 'What Rahbar did' },

  // camera
  camTitle: { ur: 'رہبر کو دکھائیں', en: 'Show Rahbar' },
  camHint: { ur: 'زخم یا مریض کو فریم میں رکھیں', en: 'Keep the injury or the person in the frame' },
  camCapture: { ur: 'تصویر لیں', en: 'Capture' },
  camAuto: { ur: 'خودکار تصویر', en: 'Auto capture in' },
  camUpload: { ur: 'گیلری سے تصویر', en: 'Upload a photo' },
  camLooking: { ur: 'رہبر تصویر دیکھ رہا ہے…', en: 'Rahbar is looking…' },
  camBlocked: { ur: 'کیمرہ نہیں کھل سکا۔ تصویر اپ لوڈ کریں یا بول کر بتائیں۔', en: 'Could not open the camera. Upload a photo or describe it instead.' },
  close: { ur: 'بند کریں', en: 'Close' },

  // handover
  handoverTitle: { ur: 'ایمبولینس پہنچ گئی', en: 'The ambulance is here' },
  handoverSub: { ur: 'یہ خلاصہ عملے کو دکھائیں', en: 'Show this summary to the crew' },
  hCase: { ur: 'کیس', en: 'Case' },
  hDuration: { ur: 'کل وقت', en: 'Time elapsed' },
  hResponse: { ur: 'ایمبولینس', en: 'Ambulance' },
  hSteps: { ur: 'ابتدائی طبی امداد', en: 'First aid given' },
  hSeen: { ur: 'کیمرے کا مشاہدہ', en: 'Camera observation' },
  hTimeline: { ur: 'ٹائم لائن', en: 'Timeline' },
  hShare: { ur: 'خلاصہ شیئر کریں', en: 'Share summary' },
  hNew: { ur: 'نیا سیشن', en: 'New session' },
  hBack: { ur: 'نقشہ دیکھیں', en: 'Watch the map' },
  stepsOf: { ur: 'قدم مکمل', en: 'steps completed' },

  // tour
  tourEmergency: { ur: 'ایمرجنسی ہے؟ ابھی شروع کریں', en: 'Emergency right now? Start' },
  tourSkip: { ur: 'چھوڑیں', en: 'Skip' },
  tourNext: { ur: 'آگے', en: 'Next' },
  tourDone: { ur: 'سمجھ گیا', en: 'Got it' },
  tourStart: { ur: 'دکھائیں (20 سیکنڈ)', en: 'Show me (20 sec)' },
  tourWelcomeT: { ur: 'AidPath میں خوش آمدید', en: 'Welcome to AidPath' },
  tourWelcomeD: {
    ur: 'ایمرجنسی میں سوچنے کا وقت نہیں ہوتا۔ یہ ایپ آپ کے لیے ایمبولینس بلاتی ہے اور اردو میں بول کر بتاتی ہے کہ کیا کرنا ہے۔',
    en: 'In an emergency there is no time to think. This app calls the ambulance for you and talks you through what to do, in Urdu.',
  },
  tour1T: { ur: 'ایک بٹن، بس', en: 'One button. That is it.' },
  tour1D: { ur: 'یہ بٹن دبائیں اور اردو میں بتائیں کیا ہوا۔ آپ کے «ہاں» کہتے ہی رہبر تمام ایمبولینس سروسز کو ایک ساتھ پیغام بھیج دیتا ہے۔', en: 'Tap it and say what happened in Urdu. The moment you say yes, Rahbar alerts every ambulance service at once.' },
  tour2T: { ur: 'بول نہیں سکتے؟', en: 'Cannot speak?' },
  tour2D: { ur: 'شور ہو یا گھبراہٹ — مسئلہ چُن لیں۔ تصویروں کے ساتھ قدم بہ قدم رہنمائی فوراً شروع ہو جائے گی۔', en: 'Noisy or panicking — just pick the problem. Illustrated step-by-step guidance starts instantly.' },
  tour3T: { ur: 'مدد کو آتے دیکھیں', en: 'Watch help arrive' },
  tour3D: { ur: 'نقشے پر قریبی ایمبولینس، رضاکار اور ہسپتال براہِ راست نظر آتے ہیں۔ جو سب سے قریب ہو، وہی آپ کی طرف آتا ہے۔', en: 'Nearby ambulances, volunteers and hospitals are live on the map. Whoever is closest comes to you.' },
  tour4T: { ur: 'ہمیشہ ایک ٹیپ پر', en: 'Always one tap away' },
  tour4D: { ur: 'انٹرنیٹ نہ ہو تب بھی یہاں سے سیدھا 1122، ایدھی یا چھیپا کو کال کریں۔', en: 'Even with no internet, call 1122, Edhi or Chhipa directly from here.' },
};

const LangContext = createContext({ lang: 'ur', setLang: () => {} });
export const LangProvider = LangContext.Provider;

export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  const t = (key) => STR[key]?.[lang] ?? STR[key]?.en ?? key;
  /** Pick the right side of any { ur, en } pair. */
  const pick = (pair) => (pair ? pair[lang] ?? pair.en ?? pair.ur : '');
  return { lang, setLang, t, pick, rtl: lang === 'ur', dir: lang === 'ur' ? 'rtl' : 'ltr' };
}
