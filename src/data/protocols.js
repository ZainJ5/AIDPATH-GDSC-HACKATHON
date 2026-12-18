// Curated first-aid library. The agent never invents medical steps: it only picks
// a protocol from here, and the app reads these steps aloud.
//
// Content follows standard lay-rescuer guidance (IFRC / Red Cross / resuscitation
// council first-aid guidelines). Have a clinician review before real-world use.
//
// Each step: ur/en = [title, instruction] for display, hi = the Urdu sentence
// written in Devanagari so a Hindi voice can speak it when the browser has no
// Urdu voice. ask: 'breathing' makes the agent wait for a yes/no answer and
// branch (yes -> recovery position, no -> CPR).
//
// Personalisation: {who} is replaced by the casualty the caller named ("والد
// صاحب", "your father"). A step may also have tailor(c), which returns wording
// (and a picture) for the injured body part: c.part is an entry of PARTS, with
// c.zone = 'arm' | 'leg' | 'head' | 'torso'. img may list several slots; the
// first one that has a picture is shown.
import { PARTS, fillWho } from '../agent/context.js';

const LIMB = new Set(['arm', 'leg']);
// Burns here always need a hospital, whatever their size.
const BURN_ALWAYS_HOSPITAL = new Set(['face', 'eye', 'neck', 'hand', 'finger', 'wrist', 'elbow', 'knee', 'ankle', 'foot', 'shoulder']);

export const PROTOCOLS = {
  collapse: {
    icon: 'UserX',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'بے ہوش شخص', en: 'Unresponsive person' },
    chip: { ur: 'بے ہوش', en: 'Unconscious' },
    brief: 'Collapsed / unresponsive adult, breathing being assessed',
    steps: [
      {
        img: ['check-response', 'cpr-check-response'],
        ur: ['ہوش چیک کریں', 'دونوں کندھے ہلائیں اور اونچی آواز میں پکاریں: "کیا آپ مجھے سن رہے ہیں؟"'],
        en: ['Check for a response', 'Tap both shoulders firmly and shout: "Can you hear me?"'],
        hi: 'होश चेक करें। दोनों कंधे हिलाएं और ऊंची आवाज़ में पुकारें: क्या आप मुझे सुन रहे हैं?',
      },
      {
        img: 'airway-head-tilt',
        ur: ['سانس کی نالی کھولیں', 'ایک ہاتھ ماتھے پر رکھ کر سر آہستہ سے پیچھے جھکائیں اور دو انگلیوں سے ٹھوڑی اوپر اٹھائیں۔'],
        en: ['Open the airway', 'Put one hand on the forehead, gently tilt the head back and lift the chin with two fingers.'],
        hi: 'सांस की नाली खोलें। एक हाथ माथे पर रखकर सर आहिस्ता से पीछे झुकाएं और दो उंगलियों से ठोड़ी ऊपर उठाएं।',
      },
      {
        img: 'cpr-check-response',
        ask: 'breathing',
        ur: ['سانس دیکھیں', 'دس سیکنڈ تک سینے کو دیکھیں۔ کیا سینہ اوپر نیچے ہو رہا ہے؟ مجھے بتائیں: سانس چل رہی ہے یا نہیں؟'],
        en: ['Check breathing', 'Watch the chest for 10 seconds. Is it rising and falling? Tell me: are they breathing or not?'],
        hi: 'सांस देखें। दस सेकंड तक सीने को देखें। क्या सीना ऊपर नीचे हो रहा है? मुझे बताएं: सांस चल रही है या नहीं?',
      },
    ],
    donts: {
      ur: ['منہ میں پانی یا کوئی چیز نہ ڈالیں', '{who} کو اکیلا نہ چھوڑیں'],
      en: ['Do not put water or anything in the mouth', 'Do not leave them alone'],
    },
  },

  cpr: {
    icon: 'HeartPulse',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'سی پی آر — سینہ دبائیں', en: 'CPR — chest compressions' },
    chip: { ur: 'سانس نہیں', en: 'Not breathing' },
    brief: 'Adult unresponsive and not breathing — bystander CPR in progress',
    steps: [
      {
        img: 'cpr-check-response',
        ur: ['سیدھا لٹائیں', '{who} کو سخت اور ہموار جگہ پر پیٹھ کے بل لٹائیں اور ان کے پہلو میں گھٹنوں کے بل بیٹھ جائیں۔'],
        en: ['Lay them flat', 'Lay {who} on their back on a firm, flat surface and kneel beside their chest.'],
        hi: 'सीधा लिटाएं। {who} को सख़्त और हमवार जगह पर पीठ के बल लिटाएं और उनके पहलू में घुटनों के बल बैठ जाएं।',
      },
      {
        img: 'cpr-hand-position',
        ur: ['ہاتھ سینے کے بیچ میں', 'ایک ہتھیلی کا نچلا حصہ سینے کے بالکل بیچ میں رکھیں۔ دوسرا ہاتھ اس کے اوپر رکھ کر انگلیاں آپس میں پھنسا لیں۔'],
        en: ['Hands on the centre of the chest', 'Place the heel of one hand on the centre of the chest. Put your other hand on top and interlock your fingers.'],
        hi: 'हाथ सीने के बीच में। एक हथेली का निचला हिस्सा सीने के बिल्कुल बीच में रखें। दूसरा हाथ उसके ऊपर रखकर उंगलियां आपस में फंसा लें।',
      },
      {
        img: 'cpr-compressions',
        metronome: true,
        ur: ['زور سے اور تیزی سے دبائیں', 'بازو سیدھے رکھیں۔ سینے کو تقریباً 5 سینٹی میٹر نیچے دبائیں اور چھوڑیں — ایک سیکنڈ میں دو بار۔ ٹک ٹک کی آواز کے ساتھ دباتے جائیں۔'],
        en: ['Push hard and fast', 'Keep your arms straight. Push the chest down about 5 cm and release — two pushes every second. Push in time with the beat.'],
        hi: 'ज़ोर से और तेज़ी से दबाएं। बाज़ू सीधे रखें। सीने को तक़रीबन पांच सेंटीमीटर नीचे दबाएं और छोड़ें, एक सेकंड में दो बार। टिक टिक की आवाज़ के साथ दबाते जाएं।',
      },
      {
        img: 'cpr-compressions',
        metronome: true,
        ur: ['رکیں نہیں', 'دباتے رہیں۔ تھک جائیں تو کسی اور کو باری دیں۔ ایمبولینس آنے تک یا {who} کے سانس لینے تک جاری رکھیں۔'],
        en: ['Do not stop', 'Keep going. If you get tired, swap with someone else. Continue until the ambulance arrives or {who} starts breathing.'],
        hi: 'रुकें नहीं। दबाते रहें। थक जाएं तो किसी और को बारी दें। एम्बुलेंस आने तक या {who} के सांस लेने तक जारी रखें।',
      },
    ],
    donts: {
      ur: ['سینہ دبانا بند نہ کریں', 'منہ میں پانی نہ ڈالیں', 'پسلی ٹوٹنے کے ڈر سے ہلکا نہ دبائیں'],
      en: ['Do not stop compressions', 'Do not pour water into the mouth', 'Do not push gently for fear of hurting them'],
    },
  },

  recovery: {
    icon: 'BedSingle',
    severity: 'urgent',
    volunteers: true,
    title: { ur: 'کروٹ پر لٹائیں', en: 'Recovery position' },
    chip: { ur: 'بے ہوش، سانس چل رہی ہے', en: 'Unconscious, breathing' },
    brief: 'Adult unconscious but breathing — placed in recovery position',
    steps: [
      {
        img: 'recovery-position',
        ur: ['بازو اور ٹانگ تیار کریں', '{who} کے پاس بیٹھیں۔ اپنی طرف والا بازو کہنی سے موڑ کر اوپر رکھیں۔ دوسرا ہاتھ ان کے گال کے ساتھ لگائیں اور دور والا گھٹنا اوپر موڑ دیں۔'],
        en: ['Position the arm and leg', 'Kneel beside them. Place the arm nearest you at a right angle. Bring the far hand against their cheek and bend the far knee up.'],
        hi: 'बाज़ू और टांग तैयार करें। {who} के पास बैठें। अपनी तरफ़ वाला बाज़ू कोहनी से मोड़कर ऊपर रखें। दूसरा हाथ उनके गाल के साथ लगाएं और दूर वाला घुटना ऊपर मोड़ दें।',
      },
      {
        img: 'recovery-position',
        ur: ['اپنی طرف کروٹ دیں', 'مڑے ہوئے گھٹنے کو پکڑ کر {who} کو آہستہ سے اپنی طرف کروٹ پر لے آئیں۔'],
        en: ['Roll them towards you', 'Pull on the bent knee and gently roll {who} onto their side, facing you.'],
        hi: 'अपनी तरफ़ करवट दें। मुड़े हुए घुटने को पकड़कर {who} को आहिस्ता से अपनी तरफ़ करवट पर ले आएं।',
      },
      {
        img: 'airway-head-tilt',
        ur: ['سر پیچھے جھکائیں', 'سر کو ذرا سا پیچھے جھکا دیں تاکہ سانس کی نالی کھلی رہے اور منہ سے رطوبت باہر نکل سکے۔'],
        en: ['Tilt the head back', 'Tilt the head back slightly so the airway stays open and any fluid can drain from the mouth.'],
        hi: 'सर पीछे झुकाएं। सर को ज़रा सा पीछे झुका दें ताकि सांस की नाली खुली रहे और मुंह से रतूबत बाहर निकल सके।',
      },
      {
        img: 'recovery-position',
        ur: ['سانس پر نظر رکھیں', '{who} کے پاس رہیں اور بار بار سانس دیکھتے رہیں۔ اگر سانس رک جائے تو فوراً مجھے بتائیں۔'],
        en: ['Keep watching the breathing', 'Stay with them and keep checking their breathing. If it stops, tell me immediately.'],
        hi: 'सांस पर नज़र रखें। {who} के पास रहें और बार बार सांस देखते रहें। अगर सांस रुक जाए तो फ़ौरन मुझे बताएं।',
      },
    ],
    donts: {
      ur: ['کھانے پینے کو کچھ نہ دیں', 'گردن یا کمر کی چوٹ کا شک ہو تو بلا ضرورت نہ ہلائیں'],
      en: ['Do not give anything to eat or drink', 'If you suspect a neck or back injury, do not move them unless needed'],
    },
    escalate: true,
  },

  choking: {
    icon: 'Wind',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'گلے میں کچھ پھنس گیا', en: 'Choking' },
    chip: { ur: 'دم گھٹنا', en: 'Choking' },
    brief: 'Adult choking — back blows / abdominal thrusts in progress',
    steps: [
      {
        img: ['choking-sign', 'choking-cough'],
        ur: ['کھانسنے کو کہیں', 'اگر وہ کھانس سکتے ہیں تو زور سے کھانسنے کو کہیں۔ اگر بول یا کھانس نہیں سکتے تو اگلا قدم کریں۔'],
        en: ['Tell them to cough', 'If they can cough, encourage them to keep coughing hard. If they cannot speak or cough, go to the next step.'],
        hi: 'खांसने को कहें। अगर वो खांस सकते हैं तो ज़ोर से खांसने को कहें। अगर बोल या खांस नहीं सकते तो अगला क़दम करें।',
      },
      {
        img: 'choking-back-blows',
        ur: ['پیٹھ پر 5 ضربیں', 'انہیں آگے کی طرف جھکائیں۔ ہتھیلی کے نچلے حصے سے دونوں کندھوں کے بیچ میں زور سے 5 بار ماریں۔'],
        en: ['5 back blows', 'Lean them forward. With the heel of your hand, give 5 sharp blows between the shoulder blades.'],
        hi: 'पीठ पर पांच ज़र्बें। उन्हें आगे की तरफ़ झुकाएं। हथेली के निचले हिस्से से दोनों कंधों के बीच में ज़ोर से पांच बार मारें।',
      },
      {
        img: 'choking-abdominal-thrusts',
        ur: ['پیٹ پر 5 جھٹکے', 'پیچھے کھڑے ہو کر دونوں بازو کمر کے گرد ڈالیں۔ مٹھی ناف سے ذرا اوپر رکھیں اور دوسرے ہاتھ سے پکڑ کر اندر اور اوپر کی طرف زور سے 5 جھٹکے دیں۔'],
        en: ['5 abdominal thrusts', 'Stand behind them and wrap your arms around the waist. Place a fist just above the navel, grip it with the other hand, and pull sharply inwards and upwards 5 times.'],
        hi: 'पेट पर पांच झटके। पीछे खड़े होकर दोनों बाज़ू कमर के गिर्द डालें। मुट्ठी नाफ़ से ज़रा ऊपर रखें और दूसरे हाथ से पकड़कर अंदर और ऊपर की तरफ़ ज़ोर से पांच झटके दें।',
      },
      {
        img: 'choking-back-blows',
        ur: ['باری باری دہرائیں', '5 ضربیں پیٹھ پر، پھر 5 جھٹکے پیٹ پر — جب تک چیز باہر نہ نکل آئے، یہی دہراتے رہیں۔'],
        en: ['Keep alternating', '5 back blows, then 5 abdominal thrusts — repeat until the object comes out.'],
        hi: 'बारी बारी दोहराएं। पांच ज़र्बें पीठ पर, फिर पांच झटके पेट पर। जब तक चीज़ बाहर ना निकल आए, यही दोहराते रहें।',
      },
    ],
    donts: {
      ur: ['منہ میں اندھا دھند انگلی نہ ڈالیں', 'پانی نہ پلائیں'],
      en: ['Do not sweep blindly inside the mouth with a finger', 'Do not give water'],
    },
    escalate: true,
  },

  bleeding: {
    icon: 'Droplets',
    severity: 'urgent',
    volunteers: true,
    title: { ur: 'شدید خون بہنا', en: 'Severe bleeding' },
    chip: { ur: 'خون بہنا', en: 'Bleeding' },
    brief: 'Severe external bleeding — direct pressure applied',
    steps: [
      {
        img: 'bleeding-direct-pressure',
        ur: ['زخم پر زور سے دبائیں', 'صاف کپڑا، دوپٹہ یا رومال زخم پر رکھیں اور ہاتھ سے مضبوطی سے دباتے رہیں۔'],
        en: ['Press hard on the wound', 'Put a clean cloth, scarf or handkerchief on the wound and press down firmly with your hand.'],
        hi: 'ज़ख़्म पर ज़ोर से दबाएं। साफ़ कपड़ा, दुपट्टा या रूमाल ज़ख़्म पर रखें और हाथ से मज़बूती से दबाते रहें।',
        tailor: ({ part: p }) => p.key !== 'neck' && {
          ur: ['زخم پر زور سے دبائیں', `صاف کپڑا، دوپٹہ یا رومال ${p.ur} کے زخم پر رکھیں اور ہاتھ سے مضبوطی سے دباتے رہیں۔`],
          en: ['Press hard on the wound', `Put a clean cloth, scarf or handkerchief on the ${p.en} wound and press down firmly with your hand.`],
          hi: `ज़ख़्म पर ज़ोर से दबाएं। साफ़ कपड़ा, दुपट्टा या रूमाल ${p.hi} के ज़ख़्म पर रखें और हाथ से मज़बूती से दबाते रहें।`,
        },
      },
      {
        img: 'bleeding-direct-pressure',
        timer: 600,
        ur: ['10 منٹ دباتے رہیں', 'بار بار کپڑا اٹھا کر نہ دیکھیں۔ اگر کپڑا خون سے بھر جائے تو اسے ہٹائے بغیر اوپر ایک اور کپڑا رکھ دیں۔'],
        en: ['Keep pressing for 10 minutes', 'Do not lift the cloth to look. If blood soaks through, put another cloth on top without removing the first.'],
        hi: 'दस मिनट दबाते रहें। बार बार कपड़ा उठाकर ना देखें। अगर कपड़ा ख़ून से भर जाए तो उसे हटाए बग़ैर ऊपर एक और कपड़ा रख दें।',
      },
      {
        img: 'bandage-wrap',
        ur: ['کپڑا کس کر باندھیں', 'کپڑے کے اوپر پٹی یا دوپٹہ مضبوطی سے باندھ دیں تاکہ دباؤ برقرار رہے — مگر اتنا تنگ نہیں کہ انگلیاں نیلی پڑ جائیں۔'],
        en: ['Tie it firmly', 'Wrap a bandage or scarf firmly over the cloth to keep the pressure on — but not so tight that the fingers turn blue.'],
        hi: 'कपड़ा कसकर बांधें। कपड़े के ऊपर पट्टी या दुपट्टा मज़बूती से बांध दें ताकि दबाव बरक़रार रहे, मगर इतना तंग नहीं कि उंगलियां नीली पड़ जाएं।',
        tailor: ({ part: p, zone }) => {
          if (p.key === 'neck') return null;
          if (zone === 'torso') {
            return {
              img: 'bleeding-direct-pressure',
              ur: ['دباؤ نہ چھوڑیں', `${p.ur} پر پٹی باندھنا مشکل ہے — ایمبولینس آنے تک کپڑے کو ہاتھ سے زور سے دبائے رکھیں۔`],
              en: ['Do not let go', `A bandage is hard to tie on the ${p.en} — keep pressing the cloth hard with your hand until the ambulance arrives.`],
              hi: `दबाव ना छोड़ें। ${p.hi} पर पट्टी बांधना मुश्किल है, एम्बुलेंस आने तक कपड़े को हाथ से ज़ोर से दबाए रखें।`,
            };
          }
          if (zone === 'head') {
            return {
              ur: ['کپڑا کس کر باندھیں', `کپڑے کے اوپر پٹی یا دوپٹہ ${p.ur} کے گرد مضبوطی سے باندھ دیں تاکہ دباؤ برقرار رہے۔`],
              en: ['Tie it firmly', `Wrap a bandage or scarf firmly around the ${p.en}, over the cloth, to keep the pressure on.`],
              hi: `कपड़ा कसकर बांधें। कपड़े के ऊपर पट्टी या दुपट्टा ${p.hi} के गिर्द मज़बूती से बांध दें ताकि दबाव बरक़रार रहे।`,
            };
          }
          const toes = zone === 'leg';
          return {
            ur: ['کپڑا کس کر باندھیں', `کپڑے کے اوپر پٹی یا دوپٹہ ${p.ur} کے گرد مضبوطی سے باندھ دیں تاکہ دباؤ برقرار رہے — مگر اتنا تنگ نہیں کہ ${toes ? 'پاؤں کی انگلیاں' : 'انگلیاں'} نیلی پڑ جائیں۔`],
            en: ['Tie it firmly', `Wrap a bandage or scarf firmly around the ${p.en}, over the cloth, to keep the pressure on — but not so tight that the ${toes ? 'toes' : 'fingers'} turn blue.`],
            hi: `कपड़ा कसकर बांधें। कपड़े के ऊपर पट्टी या दुपट्टा ${p.hi} के गिर्द मज़बूती से बांध दें ताकि दबाव बरक़रार रहे, मगर इतना तंग नहीं कि ${toes ? 'पांव की उंगलियां' : 'उंगलियां'} नीली पड़ जाएं।`,
          };
        },
      },
      {
        img: 'keep-warm',
        ur: ['لٹا دیں اور گرم رکھیں', '{who} کو لٹا دیں، چادر اوڑھا دیں اور تسلی دیتے رہیں۔'],
        en: ['Lay them down and keep them warm', 'Lay {who} down, cover them with a blanket and keep reassuring them.'],
        hi: 'लिटा दें और गर्म रखें। {who} को लिटा दें, चादर ओढ़ा दें और तसल्ली देते रहें।',
      },
    ],
    donts: {
      ur: ['زخم میں پھنسی ہوئی چیز نہ نکالیں — اس کے اردگرد دبائیں', 'زخم پر مٹی، راکھ یا کوئی پاؤڈر نہ لگائیں', 'کھانے پینے کو کچھ نہ دیں'],
      en: ['Do not pull out an object stuck in the wound — press around it', 'Do not put soil, ash or any powder on the wound', 'Do not give food or drink'],
    },
    escalate: true,
  },

  burn: {
    icon: 'Flame',
    severity: 'urgent',
    volunteers: false,
    title: { ur: 'جلنا', en: 'Burn' },
    chip: { ur: 'جل گیا', en: 'Burn' },
    brief: 'Burn injury — being cooled under running water',
    steps: [
      {
        img: 'burn-cool-water',
        timer: 1200,
        ur: ['ٹھنڈے بہتے پانی میں رکھیں', 'جلی ہوئی جگہ کو فوراً نلکے کے ٹھنڈے بہتے پانی کے نیچے رکھیں — پورے 20 منٹ تک۔'],
        en: ['Cool under running water', 'Hold the burn under cool running tap water straight away — for a full 20 minutes.'],
        hi: 'ठंडे बहते पानी में रखें। जली हुई जगह को फ़ौरन नलके के ठंडे बहते पानी के नीचे रखें, पूरे बीस मिनट तक।',
        tailor: ({ part: p, zone }) => {
          const burnt = p.f ? 'جلی ہوئی' : 'جلے ہوئے';
          const burntHi = p.f ? 'जली हुई' : 'जले हुए';
          if (LIMB.has(zone)) {
            return {
              img: ['hand', 'finger', 'wrist'].includes(p.key) ? 'burn-cool-water' : ['running-water', 'burn-cool-water'],
              ur: ['ٹھنڈے بہتے پانی میں رکھیں', `${burnt} ${p.ur} کو فوراً نلکے کے ٹھنڈے بہتے پانی کے نیچے رکھیں — پورے 20 منٹ تک۔`],
              en: ['Cool under running water', `Hold the burnt ${p.en} under cool running tap water straight away — for a full 20 minutes.`],
              hi: `ठंडे बहते पानी में रखें। ${burntHi} ${p.hi} को फ़ौरन नलके के ठंडे बहते पानी के नीचे रखें, पूरे बीस मिनट तक।`,
            };
          }
          return {
            img: ['running-water', 'burn-cool-water'],
            ur: ['ٹھنڈا پانی بہاتے رہیں', `${burnt} ${p.ur} پر نلکے یا شاور کا ٹھنڈا پانی آہستہ آہستہ بہاتے رہیں — پورے 20 منٹ تک۔`],
            en: ['Keep cool water running over it', `Keep cool water from a tap or shower running gently over the burnt ${p.en} — for a full 20 minutes.`],
            hi: `ठंडा पानी बहाते रहें। ${burntHi} ${p.hi} पर नलके या शावर का ठंडा पानी आहिस्ता आहिस्ता बहाते रहें, पूरे बीस मिनट तक।`,
          };
        },
      },
      {
        img: 'burn-cool-water',
        ur: ['زیور اور تنگ کپڑے اتاریں', 'سوجن آنے سے پہلے انگوٹھی، چوڑیاں اور گھڑی اتار دیں۔ جو کپڑا جلد سے چپک گیا ہو اسے نہ کھینچیں۔'],
        en: ['Remove jewellery and tight clothing', 'Take off rings, bangles and watches before swelling starts. Do not pull off cloth that is stuck to the skin.'],
        hi: 'ज़ेवर और तंग कपड़े उतारें। सूजन आने से पहले अंगूठी, चूड़ियां और घड़ी उतार दें। जो कपड़ा जिल्द से चिपक गया हो उसे ना खींचें।',
        tailor: ({ part: p, zone }) => {
          const stuck = { ur: 'جو کپڑا جلد سے چپک گیا ہو اسے نہ کھینچیں۔', en: 'Do not pull off cloth that is stuck to the skin.', hi: 'जो कपड़ा जिल्द से चिपक गया हो उसे ना खींचें।' };
          if (zone === 'arm') {
            return {
              ur: ['زیور اور تنگ کپڑے اتاریں', `سوجن آنے سے پہلے ${p.ur} سے انگوٹھی، چوڑیاں اور گھڑی اتار دیں۔ ${stuck.ur}`],
              en: ['Remove jewellery and tight clothing', `Take rings, bangles and watches off the ${p.en} before swelling starts. ${stuck.en}`],
              hi: `ज़ेवर और तंग कपड़े उतारें। सूजन आने से पहले ${p.hi} से अंगूठी, चूड़ियां और घड़ी उतार दें। ${stuck.hi}`,
            };
          }
          if (zone === 'leg') {
            return {
              img: ['running-water', 'burn-cool-water'],
              ur: ['جوتا اور تنگ کپڑے اتاریں', `سوجن آنے سے پہلے جوتا، جراب اور پائل اتار دیں۔ ${stuck.ur}`],
              en: ['Remove shoes and tight clothing', `Take off the shoe, sock and any anklet before swelling starts. ${stuck.en}`],
              hi: `जूता और तंग कपड़े उतारें। सूजन आने से पहले जूता, जुराब और पायल उतार दें। ${stuck.hi}`,
            };
          }
          if (zone === 'head') {
            return {
              ur: ['زیور اور تنگ کپڑے اتاریں', `سوجن آنے سے پہلے ہار، بالیاں، عینک اور گلے کے تنگ کپڑے اتار دیں۔ ${stuck.ur}`],
              en: ['Remove jewellery and tight clothing', `Take off necklaces, earrings, glasses and anything tight around the neck before swelling starts. ${stuck.en}`],
              hi: `ज़ेवर और तंग कपड़े उतारें। सूजन आने से पहले हार, बालियां, ऐनक और गले के तंग कपड़े उतार दें। ${stuck.hi}`,
            };
          }
          return {
            ur: ['تنگ کپڑے ڈھیلے کریں', `${p.ur} کے اوپر سے تنگ کپڑے اور بیلٹ آہستہ سے ہٹا دیں۔ ${stuck.ur}`],
            en: ['Loosen tight clothing', `Gently take tight clothing and belts off the ${p.en}. ${stuck.en}`],
            hi: `तंग कपड़े ढीले करें। ${p.hi} के ऊपर से तंग कपड़े और बेल्ट आहिस्ता से हटा दें। ${stuck.hi}`,
          };
        },
      },
      {
        img: 'burn-cover',
        ur: ['ہلکے سے ڈھانپیں', 'ٹھنڈا کرنے کے بعد پلاسٹک کی صاف شیٹ یا صاف، بغیر روئیں والے کپڑے سے ڈھیلا ڈھانپ دیں۔'],
        en: ['Cover loosely', 'After cooling, cover the burn loosely with clean cling film or a clean, non-fluffy cloth.'],
        hi: 'हल्के से ढांपें। ठंडा करने के बाद प्लास्टिक की साफ़ शीट या साफ़, बग़ैर रोएं वाले कपड़े से ढीला ढांप दें।',
        tailor: ({ part: p }) => {
          if (p.key === 'face' || p.key === 'eye') {
            return {
              img: ['running-water', 'burn-cover'],
              ur: ['چہرہ کھلا رہنے دیں', 'چہرے پر پلاسٹک یا کپڑا نہ لپیٹیں۔ ٹھنڈا پانی بہاتے رہیں اور {who} کو بٹھا کر رکھیں تاکہ سوجن کم رہے۔'],
              en: ['Leave the face uncovered', 'Do not wrap plastic or cloth over the face. Keep cooling with water and keep {who} sitting up so there is less swelling.'],
              hi: 'चेहरा खुला रहने दें। चेहरे पर प्लास्टिक या कपड़ा ना लपेटें। ठंडा पानी बहाते रहें और {who} को बिठाकर रखें ताकि सूजन कम रहे।',
            };
          }
          return {
            ur: ['ہلکے سے ڈھانپیں', `ٹھنڈا کرنے کے بعد ${p.ur} کو پلاسٹک کی صاف شیٹ یا صاف، بغیر روئیں والے کپڑے سے ڈھیلا ڈھانپ دیں۔`],
            en: ['Cover loosely', `After cooling, cover the ${p.en} loosely with clean cling film or a clean, non-fluffy cloth.`],
            hi: `हल्के से ढांपें। ठंडा करने के बाद ${p.hi} को प्लास्टिक की साफ़ शीट या साफ़, बग़ैर रोएं वाले कपड़े से ढीला ढांप दें।`,
          };
        },
      },
      {
        img: 'burn-cover',
        ur: ['ہسپتال کب ضروری ہے', 'اگر جلن ہتھیلی سے بڑی ہو، چہرے، ہاتھ یا جوڑ پر ہو، یا مریض بچہ ہو تو ہسپتال ضرور جائیں۔'],
        en: ['When hospital is needed', 'Go to hospital if the burn is bigger than the palm, is on the face, hands or a joint, or the person is a child.'],
        hi: 'अस्पताल कब ज़रूरी है। अगर जलन हथेली से बड़ी हो, चेहरे, हाथ या जोड़ पर हो, या मरीज़ बच्चा हो तो अस्पताल ज़रूर जाएं।',
        tailor: ({ part: p }) => (BURN_ALWAYS_HOSPITAL.has(p.key)
          ? {
            ur: ['ہسپتال ضرور دکھائیں', `${p.ur} کا جلنا معمولی نہیں ہوتا — چھوٹا لگے تب بھی ہسپتال ضرور دکھائیں۔`],
            en: ['This needs a hospital', `A burn on the ${p.en} is never minor — have it seen at a hospital even if it looks small.`],
            hi: `अस्पताल ज़रूर दिखाएं। ${p.hi} का जलना मामूली नहीं होता, छोटा लगे तब भी अस्पताल ज़रूर दिखाएं।`,
          }
          : {
            ur: ['ہسپتال کب ضروری ہے', `اگر ${p.ur} کی جلن ہتھیلی سے بڑی ہو، یا مریض بچہ ہو تو ہسپتال ضرور جائیں۔`],
            en: ['When hospital is needed', `Go to hospital if the burn on the ${p.en} is bigger than the palm, or the person is a child.`],
            hi: `अस्पताल कब ज़रूरी है। अगर ${p.hi} की जलन हथेली से बड़ी हो, या मरीज़ बच्चा हो तो अस्पताल ज़रूर जाएं।`,
          }),
      },
    ],
    donts: {
      ur: ['ٹوتھ پیسٹ، گھی، تیل یا انڈا نہ لگائیں', 'برف نہ لگائیں', 'چھالے نہ پھوڑیں'],
      en: ['Do not apply toothpaste, ghee, oil or egg', 'Do not apply ice', 'Do not burst blisters'],
    },
  },

  fracture: {
    icon: 'Bone',
    severity: 'urgent',
    volunteers: false,
    title: { ur: 'ہڈی ٹوٹنا', en: 'Broken bone' },
    chip: { ur: 'ہڈی ٹوٹی', en: 'Fracture' },
    brief: 'Suspected fracture — limb immobilised',
    steps: [
      {
        img: 'fracture-splint',
        ur: ['ہلنے نہ دیں', 'زخمی حصے کو جس حالت میں ہے اسی میں رہنے دیں اور ہاتھوں سے سہارا دیں۔ سیدھا کرنے کی کوشش نہ کریں۔'],
        en: ['Keep it still', 'Leave the injured part in the position you found it and support it with your hands. Do not try to straighten it.'],
        hi: 'हिलने ना दें। ज़ख़्मी हिस्से को जिस हालत में है उसी में रहने दें और हाथों से सहारा दें। सीधा करने की कोशिश ना करें।',
        tailor: ({ part: p, zone }) => (LIMB.has(zone)
          ? {
            img: zone === 'leg' ? 'leg-splint' : ['arm-splint', 'fracture-splint'],
            ur: ['ہلنے نہ دیں', `${p.ur} کو جس حالت میں ہے اسی میں رہنے دیں اور ہاتھوں سے سہارا دیں۔ سیدھا کرنے کی کوشش نہ کریں۔`],
            en: ['Keep it still', `Leave the ${p.en} in the position you found it and support it with your hands. Do not try to straighten it.`],
            hi: `हिलने ना दें। ${p.hi} को जिस हालत में है उसी में रहने दें और हाथों से सहारा दें। सीधा करने की कोशिश ना करें।`,
          }
          : {
            img: 'head-support',
            ur: ['بالکل نہ ہلائیں', `${p.ur} کی چوٹ میں {who} کو بالکل نہ ہلائیں۔ سر اور گردن کو دونوں ہاتھوں سے سہارا دے کر ساکن رکھیں۔`],
            en: ['Do not move them at all', `With an injured ${p.en}, do not move {who} at all. Hold the head and neck still with both hands.`],
            hi: `बिल्कुल ना हिलाएं। ${p.hi} की चोट में {who} को बिल्कुल ना हिलाएं। सर और गर्दन को दोनों हाथों से सहारा देकर साकिन रखें।`,
          }),
      },
      {
        img: 'fracture-splint',
        ur: ['سہارا باندھیں', 'لکڑی، گتے یا تہہ کیے ہوئے اخبار کو ساتھ رکھ کر چوٹ کے اوپر اور نیچے کپڑے سے نرمی سے باندھ دیں۔ بازو ہو تو دوپٹے سے گلے میں لٹکا دیں۔'],
        en: ['Support and splint', 'Place a stick, cardboard or folded newspaper alongside and tie it gently above and below the injury. For an arm, make a sling with a scarf.'],
        hi: 'सहारा बांधें। लकड़ी, गत्ते या तह किए हुए अख़बार को साथ रखकर चोट के ऊपर और नीचे कपड़े से नर्मी से बांध दें। बाज़ू हो तो दुपट्टे से गले में लटका दें।',
        tailor: ({ part: p, zone }) => {
          if (zone === 'arm') {
            return {
              img: 'fracture-splint',
              ur: ['سہارا باندھیں اور گلے میں لٹکائیں', `گتے یا تہہ کیے ہوئے اخبار کو ${p.ur} کے ساتھ رکھ کر چوٹ کے اوپر اور نیچے کپڑے سے نرمی سے باندھ دیں، پھر دوپٹے سے بازو کو گلے میں لٹکا دیں۔`],
              en: ['Splint it and make a sling', `Place cardboard or a folded newspaper along the ${p.en} and tie it gently above and below the injury, then hang the arm in a sling made from a scarf.`],
              hi: `सहारा बांधें और गले में लटकाएं। गत्ते या तह किए हुए अख़बार को ${p.hi} के साथ रखकर चोट के ऊपर और नीचे कपड़े से नर्मी से बांध दें, फिर दुपट्टे से बाज़ू को गले में लटका दें।`,
            };
          }
          if (zone === 'leg') {
            return {
              img: 'leg-splint',
              ur: ['سہارا باندھیں', `لکڑی، گتے یا تہہ کیے ہوئے کمبل کو ${p.ur} کے ساتھ رکھ کر چوٹ کے اوپر اور نیچے کپڑے سے نرمی سے باندھ دیں۔ کچھ نہ ملے تو زخمی ٹانگ کو دوسری ٹانگ کے ساتھ باندھ دیں۔`],
              en: ['Support and splint', `Place a stick, cardboard or a folded blanket along the ${p.en} and tie it gently above and below the injury. If you have nothing, tie the injured leg to the other leg.`],
              hi: `सहारा बांधें। लकड़ी, गत्ते या तह किए हुए कंबल को ${p.hi} के साथ रखकर चोट के ऊपर और नीचे कपड़े से नर्मी से बांध दें। कुछ ना मिले तो ज़ख़्मी टांग को दूसरी टांग के साथ बांध दें।`,
            };
          }
          return {
            img: 'head-support',
            ur: ['کچھ نہ باندھیں', `${p.ur} پر کچھ نہ باندھیں۔ {who} کو اسی حالت میں رہنے دیں اور ایمبولینس آنے تک ساکن رکھیں۔`],
            en: ['Do not tie anything', `Do not tie anything on the ${p.en}. Leave {who} as they are and keep them still until the ambulance arrives.`],
            hi: `कुछ ना बांधें। ${p.hi} पर कुछ ना बांधें। {who} को उसी हालत में रहने दें और एम्बुलेंस आने तक साकिन रखें।`,
          };
        },
      },
      {
        img: 'cold-pack',
        ur: ['ٹھنڈی ٹکور کریں', 'برف کو کپڑے میں لپیٹ کر سوجن والی جگہ پر رکھیں۔ برف سیدھی جلد پر نہ لگائیں۔'],
        en: ['Apply a cold pack', 'Wrap ice in a cloth and hold it on the swelling. Do not put ice directly on the skin.'],
        hi: 'ठंडी टकोर करें। बर्फ़ को कपड़े में लपेटकर सूजन वाली जगह पर रखें। बर्फ़ सीधी जिल्द पर ना लगाएं।',
        tailor: ({ part: p }) => ({
          ur: ['ٹھنڈی ٹکور کریں', `برف کو کپڑے میں لپیٹ کر ${p.ur} کی سوجن پر رکھیں۔ برف سیدھی جلد پر نہ لگائیں۔`],
          en: ['Apply a cold pack', `Wrap ice in a cloth and hold it on the swollen ${p.en}. Do not put ice directly on the skin.`],
          hi: `ठंडी टकोर करें। बर्फ़ को कपड़े में लपेटकर ${p.hi} की सूजन पर रखें। बर्फ़ सीधी जिल्द पर ना लगाएं।`,
        }),
      },
      {
        img: 'wound-cover',
        ur: ['کھلا زخم ہو تو ڈھانپیں', 'اگر ہڈی باہر نظر آ رہی ہو تو اسے اندر نہ دھکیلیں۔ صاف کپڑے سے ہلکا سا ڈھانپ دیں۔'],
        en: ['Cover any open wound', 'If bone is visible, do not push it back in. Cover it lightly with a clean cloth.'],
        hi: 'खुला ज़ख़्म हो तो ढांपें। अगर हड्डी बाहर नज़र आ रही हो तो उसे अंदर ना धकेलें। साफ़ कपड़े से हल्का सा ढांप दें।',
      },
    ],
    donts: {
      ur: ['ہڈی سیدھی کرنے یا مالش کی کوشش نہ کریں', 'گردن یا کمر کی چوٹ ہو تو بالکل نہ ہلائیں', 'کھانے پینے کو کچھ نہ دیں'],
      en: ['Do not try to straighten or massage it', 'If the neck or back is hurt, do not move them at all', 'Do not give food or drink'],
    },
  },

  heart_attack: {
    icon: 'Activity',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'دل کا دورہ', en: 'Heart attack' },
    chip: { ur: 'سینے میں درد', en: 'Chest pain' },
    brief: 'Conscious adult with chest pain — suspected heart attack',
    steps: [
      {
        img: 'heart-attack-position',
        ur: ['بٹھا دیں اور آرام دیں', '{who} کو دیوار یا تکیے سے ٹیک لگا کر آدھا بٹھا دیں، گھٹنے موڑ دیں۔ چلنے پھرنے نہ دیں۔'],
        en: ['Sit them down to rest', 'Sit {who} half-upright against a wall or cushions with knees bent. Do not let them walk around.'],
        hi: 'बिठा दें और आराम दें। {who} को दीवार या तकिये से टेक लगाकर आधा बिठा दें, घुटने मोड़ दें। चलने फिरने ना दें।',
      },
      {
        img: 'heart-attack-position',
        ur: ['تنگ کپڑے ڈھیلے کریں', 'گلے، سینے اور کمر کے تنگ کپڑے ڈھیلے کر دیں اور تازہ ہوا آنے دیں۔'],
        en: ['Loosen tight clothing', 'Loosen tight clothing at the neck, chest and waist and let in fresh air.'],
        hi: 'तंग कपड़े ढीले करें। गले, सीने और कमर के तंग कपड़े ढीले कर दें और ताज़ा हवा आने दें।',
      },
      {
        img: ['aspirin', 'heart-attack-position'],
        ur: ['اسپرین چبانے کو دیں', 'اگر مریض بالغ ہے، ہوش میں ہے اور اسے اسپرین سے الرجی نہیں، تو ایک ڈسپرین (300 ملی گرام) آہستہ آہستہ چبانے کو دیں۔'],
        en: ['Give aspirin to chew', 'If the person is an adult, awake and not allergic to aspirin, give one 300 mg aspirin (Disprin) to chew slowly.'],
        hi: 'एस्पिरिन चबाने को दें। अगर मरीज़ बालिग़ है, होश में है और उसे एस्पिरिन से एलर्जी नहीं, तो एक डिस्प्रिन, तीन सौ मिलीग्राम, आहिस्ता आहिस्ता चबाने को दें।',
      },
      {
        img: 'heart-attack-position',
        ur: ['ساتھ رہیں', '{who} کو تسلی دیں اور ان کی سانس پر نظر رکھیں۔ اگر وہ بے ہوش ہو جائیں تو فوراً مجھے بتائیں۔'],
        en: ['Stay with them', 'Reassure them and watch their breathing. If they become unresponsive, tell me immediately.'],
        hi: 'साथ रहें। {who} को तसल्ली दें और उनकी सांस पर नज़र रखें। अगर वो बेहोश हो जाएं तो फ़ौरन मुझे बताएं।',
      },
    ],
    donts: {
      ur: ['{who} کو چلنے یا سیڑھیاں اترنے نہ دیں', '16 سال سے کم عمر یا الرجی والے کو اسپرین نہ دیں', 'کھانے پینے کو کچھ اور نہ دیں'],
      en: ['Do not let them walk or use stairs', 'No aspirin for anyone under 16 or allergic to it', 'Do not give anything else to eat or drink'],
    },
    escalate: true,
  },

  stroke: {
    icon: 'Brain',
    severity: 'critical',
    volunteers: false,
    title: { ur: 'فالج', en: 'Stroke' },
    chip: { ur: 'فالج', en: 'Stroke' },
    brief: 'Suspected stroke — FAST signs being checked, onset time noted',
    steps: [
      {
        img: 'stroke-fast',
        ur: ['تین چیزیں چیک کریں', 'مسکرانے کو کہیں — کیا چہرہ ایک طرف لٹک رہا ہے؟ دونوں بازو اٹھانے کو کہیں — کیا ایک نیچے گر رہا ہے؟ کوئی جملہ بلوائیں — کیا زبان لڑکھڑا رہی ہے؟'],
        en: ['Check three things', 'Ask them to smile — does one side of the face droop? Ask them to raise both arms — does one drift down? Ask them to say a sentence — is the speech slurred?'],
        hi: 'तीन चीज़ें चेक करें। मुस्कुराने को कहें, क्या चेहरा एक तरफ़ लटक रहा है? दोनों बाज़ू उठाने को कहें, क्या एक नीचे गिर रहा है? कोई जुमला बुलवाएं, क्या ज़बान लड़खड़ा रही है?',
      },
      {
        img: ['note-time', 'stroke-fast'],
        ur: ['وقت نوٹ کریں', 'یاد رکھیں کہ علامات کس وقت شروع ہوئیں — ایمبولینس کے عملے کو یہ ضرور بتائیں۔ ہر منٹ قیمتی ہے۔'],
        en: ['Note the time', 'Remember what time the symptoms started and tell the ambulance crew. Every minute counts.'],
        hi: 'वक़्त नोट करें। याद रखें कि अलामात किस वक़्त शुरू हुईं, एम्बुलेंस के अमले को ये ज़रूर बताएं। हर मिनट क़ीमती है।',
      },
      {
        img: 'recovery-position',
        ur: ['آرام سے لٹائیں', 'اگر ہوش میں ہیں تو سر اور کندھے ذرا اونچے رکھ کر لٹائیں۔ اگر بے ہوش ہیں مگر سانس چل رہی ہے تو کروٹ پر لٹا دیں۔'],
        en: ['Lay them down comfortably', 'If awake, lay them down with head and shoulders slightly raised. If unconscious but breathing, place them on their side.'],
        hi: 'आराम से लिटाएं। अगर होश में हैं तो सर और कंधे ज़रा ऊंचे रखकर लिटाएं। अगर बेहोश हैं मगर सांस चल रही है तो करवट पर लिटा दें।',
      },
      {
        img: 'stroke-fast',
        ur: ['منہ سے کچھ نہ دیں', 'کھانا، پانی یا کوئی دوا نہ دیں — {who} کو نگلنے میں مشکل ہو سکتی ہے۔ تسلی دیتے رہیں۔'],
        en: ['Nothing by mouth', 'Do not give food, water or any medicine — they may not be able to swallow. Keep reassuring them.'],
        hi: 'मुंह से कुछ ना दें। खाना, पानी या कोई दवा ना दें, {who} को निगलने में मुश्किल हो सकती है। तसल्ली देते रहें।',
      },
    ],
    donts: {
      ur: ['اسپرین یا کوئی دوا نہ دیں', '"خود ٹھیک ہو جائے گا" سوچ کر انتظار نہ کریں'],
      en: ['Do not give aspirin or any medicine', 'Do not wait to see if it passes'],
    },
    escalate: true,
  },

  seizure: {
    icon: 'Zap',
    severity: 'urgent',
    volunteers: false,
    title: { ur: 'مرگی کا دورہ', en: 'Seizure' },
    chip: { ur: 'جھٹکے / دورہ', en: 'Seizure' },
    brief: 'Seizure in progress — casualty protected from injury, duration being timed',
    steps: [
      {
        img: 'seizure-protect',
        ur: ['اردگرد جگہ خالی کریں', 'سخت اور نوکیلی چیزیں دور ہٹا دیں۔ {who} کو پکڑ کر روکنے کی کوشش نہ کریں۔'],
        en: ['Clear the space', 'Move hard and sharp objects away. Do not try to hold {who} down.'],
        hi: 'इर्द गिर्द जगह ख़ाली करें। सख़्त और नुकीली चीज़ें दूर हटा दें। {who} को पकड़कर रोकने की कोशिश ना करें।',
      },
      {
        img: 'seizure-protect',
        ur: ['سر کے نیچے نرم چیز رکھیں', 'تہہ کیا ہوا کپڑا یا تکیہ سر کے نیچے رکھ دیں اور گلے کے تنگ کپڑے ڈھیلے کر دیں۔'],
        en: ['Cushion the head', 'Put folded clothing or a pillow under the head and loosen anything tight around the neck.'],
        hi: 'सर के नीचे नर्म चीज़ रखें। तह किया हुआ कपड़ा या तकिया सर के नीचे रख दें और गले के तंग कपड़े ढीले कर दें।',
      },
      {
        img: ['note-time', 'seizure-protect'],
        timer: 300,
        ur: ['وقت دیکھیں', 'دیکھیں دورہ کتنی دیر رہتا ہے۔ اگر 5 منٹ سے زیادہ رہے تو یہ بہت سنگین ہے — عملے کو ضرور بتائیں۔'],
        en: ['Time the seizure', 'Note how long it lasts. More than 5 minutes is very serious — tell the crew.'],
        hi: 'वक़्त देखें। देखें दौरा कितनी देर रहता है। अगर पांच मिनट से ज़्यादा रहे तो ये बहुत संगीन है, अमले को ज़रूर बताएं।',
      },
      {
        img: 'recovery-position',
        ur: ['جھٹکے رکنے پر کروٹ دیں', 'جب جھٹکے رک جائیں تو {who} کو کروٹ پر لٹا دیں، سانس دیکھیں اور پوری طرح ہوش آنے تک ساتھ رہیں۔'],
        en: ['Recovery position afterwards', 'When the jerking stops, roll them onto their side, check breathing and stay until they are fully awake.'],
        hi: 'झटके रुकने पर करवट दें। जब झटके रुक जाएं तो {who} को करवट पर लिटा दें, सांस देखें और पूरी तरह होश आने तक साथ रहें।',
      },
    ],
    donts: {
      ur: ['منہ میں چمچ، انگلی، پانی یا کوئی چیز نہ ڈالیں', 'جوتا یا پیاز نہ سنگھائیں', 'زبردستی نہ پکڑیں'],
      en: ['Do not put a spoon, fingers, water or anything in the mouth', 'Do not make them smell a shoe or onion', 'Do not restrain them'],
    },
    escalate: true,
  },

  snake_bite: {
    icon: 'Syringe',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'سانپ کا ڈسنا', en: 'Snake bite' },
    chip: { ur: 'سانپ نے کاٹا', en: 'Snake bite' },
    brief: 'Snake bite — limb immobilised, needs anti-venom capable hospital',
    steps: [
      {
        img: 'snake-bite',
        ur: ['پرسکون اور ساکن رکھیں', 'سانپ سے دور ہو جائیں۔ {who} کو لٹا دیں اور ہلنے نہ دیں — حرکت سے زہر تیزی سے پھیلتا ہے۔'],
        en: ['Keep them calm and still', 'Move away from the snake. Lay {who} down and keep them still — movement spreads venom faster.'],
        hi: 'पुरसुकून और साकिन रखें। सांप से दूर हो जाएं। {who} को लिटा दें और हिलने ना दें, हरकत से ज़हर तेज़ी से फैलता है।',
      },
      {
        img: 'snake-bite',
        ur: ['انگوٹھی اور چوڑیاں اتاریں', 'سوجن سے پہلے ڈسے ہوئے ہاتھ یا پاؤں سے انگوٹھی، چوڑیاں، گھڑی اور تنگ کپڑے اتار دیں۔'],
        en: ['Remove rings and bangles', 'Before swelling starts, take rings, bangles, watches and tight clothing off the bitten limb.'],
        hi: 'अंगूठी और चूड़ियां उतारें। सूजन से पहले डसे हुए हाथ या पांव से अंगूठी, चूड़ियां, घड़ी और तंग कपड़े उतार दें।',
        tailor: ({ part: p, zone }) => {
          if (!LIMB.has(zone)) return null;
          const bitten = p.f ? 'ڈسی ہوئی' : 'ڈسے ہوئے';
          const bittenHi = p.f ? 'डसी हुई' : 'डसे हुए';
          return zone === 'arm'
            ? {
              ur: ['انگوٹھی اور چوڑیاں اتاریں', `سوجن سے پہلے ${bitten} ${p.ur} سے انگوٹھی، چوڑیاں، گھڑی اور تنگ کپڑے اتار دیں۔`],
              en: ['Remove rings and bangles', `Before swelling starts, take rings, bangles, watches and tight clothing off the bitten ${p.en}.`],
              hi: `अंगूठी और चूड़ियां उतारें। सूजन से पहले ${bittenHi} ${p.hi} से अंगूठी, चूड़ियां, घड़ी और तंग कपड़े उतार दें।`,
            }
            : {
              ur: ['جوتا اور تنگ کپڑے اتاریں', `سوجن سے پہلے ${bitten} ${p.ur} سے جوتا، جراب، پائل اور تنگ کپڑے اتار دیں۔`],
              en: ['Remove shoes and tight clothing', `Before swelling starts, take the shoe, sock, any anklet and tight clothing off the bitten ${p.en}.`],
              hi: `जूता और तंग कपड़े उतारें। सूजन से पहले ${bittenHi} ${p.hi} से जूता, जुराब, पायल और तंग कपड़े उतार दें।`,
            };
        },
      },
      {
        img: 'fracture-splint',
        ur: ['حصے کو ہلنے سے روکیں', 'ڈسے ہوئے بازو یا ٹانگ کو لکڑی اور کپڑے سے ٹوٹی ہڈی کی طرح باندھ کر ساکن کر دیں اور دل کی سطح سے نیچے رکھیں۔'],
        en: ['Immobilise the limb', 'Splint the bitten arm or leg like a broken bone so it cannot move, and keep it below heart level.'],
        hi: 'हिस्से को हिलने से रोकें। डसे हुए बाज़ू या टांग को लकड़ी और कपड़े से टूटी हड्डी की तरह बांधकर साकिन कर दें और दिल की सतह से नीचे रखें।',
        tailor: ({ part: p, zone }) => LIMB.has(zone) && {
          img: zone === 'leg' ? ['leg-splint', 'fracture-splint'] : ['arm-splint', 'fracture-splint'],
          ur: ['حصے کو ہلنے سے روکیں', `${p.f ? 'ڈسی ہوئی' : 'ڈسے ہوئے'} ${p.ur} کو لکڑی اور کپڑے سے ٹوٹی ہڈی کی طرح باندھ کر ساکن کر دیں اور دل کی سطح سے نیچے رکھیں۔`],
          en: ['Immobilise the limb', `Splint the bitten ${p.en} like a broken bone so it cannot move, and keep it below heart level.`],
          hi: `हिस्से को हिलने से रोकें। ${p.f ? 'डसी हुई' : 'डसे हुए'} ${p.hi} को लकड़ी और कपड़े से टूटी हड्डी की तरह बांधकर साकिन कर दें और दिल की सतह से नीचे रखें।`,
        },
      },
      {
        img: 'snake-bite',
        ur: ['فوراً ہسپتال', 'سانپ کا رنگ اور شکل یاد رکھیں مگر اسے پکڑنے کی کوشش نہ کریں۔ علاج صرف ہسپتال میں زہر کا تریاق ہے۔'],
        en: ['Hospital, fast', 'Remember the snake’s colour and shape, but do not try to catch it. The only treatment is anti-venom at a hospital.'],
        hi: 'फ़ौरन अस्पताल। सांप का रंग और शक्ल याद रखें मगर उसे पकड़ने की कोशिश ना करें। इलाज सिर्फ़ अस्पताल में ज़हर का तिरयाक़ है।',
      },
    ],
    donts: {
      ur: ['زخم کو نہ کاٹیں اور زہر نہ چوسیں', 'کس کر رسی یا پٹی نہ باندھیں', 'برف نہ لگائیں', 'دیسی ٹوٹکوں یا دم درود میں وقت ضائع نہ کریں'],
      en: ['Do not cut the wound or suck the venom', 'Do not tie a tight band or rope', 'Do not apply ice', 'Do not lose time on home remedies or faith healing'],
    },
    escalate: true,
  },

  heatstroke: {
    icon: 'ThermometerSun',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'لُو لگنا', en: 'Heatstroke' },
    chip: { ur: 'لُو لگ گئی', en: 'Heatstroke' },
    brief: 'Suspected heatstroke — active cooling in progress',
    steps: [
      {
        img: 'heatstroke-cooling',
        ur: ['ٹھنڈی جگہ لے جائیں', '{who} کو فوراً سائے یا ٹھنڈے کمرے میں لے جا کر لٹا دیں۔'],
        en: ['Move to a cool place', 'Get {who} into shade or a cool room straight away and lay them down.'],
        hi: 'ठंडी जगह ले जाएं। {who} को फ़ौरन साये या ठंडे कमरे में ले जाकर लिटा दें।',
      },
      {
        img: 'heatstroke-cooling',
        ur: ['جسم کو تیزی سے ٹھنڈا کریں', 'فالتو کپڑے اتار دیں۔ جسم پر ٹھنڈا پانی ڈالیں یا گیلی چادر لپیٹیں اور پنکھا جھلیں۔ گردن، بغلوں اور رانوں پر ٹھنڈی پٹیاں رکھیں۔'],
        en: ['Cool the body fast', 'Remove extra clothing. Pour cool water over the body or wrap them in a wet sheet and fan them. Put cold cloths on the neck, armpits and groin.'],
        hi: 'जिस्म को तेज़ी से ठंडा करें। फ़ालतू कपड़े उतार दें। जिस्म पर ठंडा पानी डालें या गीली चादर लपेटें और पंखा झलें। गर्दन, बग़लों और रानों पर ठंडी पट्टियां रखें।',
      },
      {
        img: 'heatstroke-cooling',
        ur: ['ہوش میں ہوں تو پانی دیں', 'اگر مریض پوری طرح ہوش میں ہے تو ٹھنڈا پانی یا او آر ایس گھونٹ گھونٹ پلائیں۔'],
        en: ['Water only if fully awake', 'If the person is fully awake, give small sips of cool water or ORS.'],
        hi: 'होश में हों तो पानी दें। अगर मरीज़ पूरी तरह होश में है तो ठंडा पानी या ओ आर एस घूंट घूंट पिलाएं।',
      },
      {
        img: 'recovery-position',
        ur: ['غنودگی ہو تو کچھ نہ پلائیں', 'اگر مریض غنودگی میں ہے یا جھٹکے آ رہے ہیں تو کچھ نہ پلائیں، کروٹ پر لٹائیں اور ٹھنڈا کرتے رہیں۔'],
        en: ['No drinks if drowsy', 'If they are drowsy or fitting, give nothing to drink, lay them on their side and keep cooling.'],
        hi: 'ग़ुनूदगी हो तो कुछ ना पिलाएं। अगर मरीज़ ग़ुनूदगी में है या झटके आ रहे हैं तो कुछ ना पिलाएं, करवट पर लिटाएं और ठंडा करते रहें।',
      },
    ],
    donts: {
      ur: ['بخار کی دوا (پیناڈول) نہ دیں — یہ لُو میں کام نہیں کرتی', 'غنودگی والے مریض کو کچھ نہ پلائیں'],
      en: ['Do not give fever medicine (paracetamol) — it does not work for heatstroke', 'Do not give drinks to a drowsy person'],
    },
    escalate: true,
  },

  electric_shock: {
    icon: 'PlugZap',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'کرنٹ لگنا', en: 'Electric shock' },
    chip: { ur: 'کرنٹ لگا', en: 'Electric shock' },
    brief: 'Electric shock — power isolated, casualty being assessed',
    steps: [
      {
        img: 'electric-shock',
        ur: ['ہاتھ نہ لگائیں — پہلے بجلی بند کریں', '{who} کو ہاتھ مت لگائیں۔ پہلے مین سوئچ بند کریں یا پلگ نکال دیں۔'],
        en: ['Do not touch — cut the power first', 'Do not touch {who}. Switch off the mains or pull out the plug first.'],
        hi: 'हाथ ना लगाएं, पहले बिजली बंद करें। {who} को हाथ मत लगाएं। पहले मेन स्विच बंद करें या प्लग निकाल दें।',
      },
      {
        img: 'dry-stick',
        ur: ['بجلی بند نہ ہو تو سوکھی لکڑی سے ہٹائیں', 'سوکھی لکڑی یا ربڑ پر کھڑے ہو کر سوکھے ڈنڈے یا پلاسٹک سے تار کو {who} سے دور دھکیلیں۔ دھات یا گیلی چیز ہرگز استعمال نہ کریں۔'],
        en: ['If you cannot cut power, use dry wood', 'Stand on dry wood or rubber and push the wire away with a dry wooden stick or plastic. Never use metal or anything wet.'],
        hi: 'बिजली बंद ना हो तो सूखी लकड़ी से हटाएं। सूखी लकड़ी या रबड़ पर खड़े होकर सूखे डंडे या प्लास्टिक से तार को {who} से दूर धकेलें। धात या गीली चीज़ हरगिज़ इस्तेमाल ना करें।',
      },
      {
        img: 'cpr-check-response',
        ask: 'breathing',
        ur: ['ہوش اور سانس دیکھیں', 'اب کندھے ہلا کر پکاریں اور دس سیکنڈ سینہ دیکھیں۔ مجھے بتائیں: سانس چل رہی ہے یا نہیں؟'],
        en: ['Check response and breathing', 'Now tap the shoulders, shout, and watch the chest for 10 seconds. Tell me: are they breathing or not?'],
        hi: 'होश और सांस देखें। अब कंधे हिलाकर पुकारें और दस सेकंड सीना देखें। मुझे बताएं: सांस चल रही है या नहीं?',
      },
    ],
    donts: {
      ur: ['بجلی بند ہونے سے پہلے {who} کو نہ چھوئیں', 'گری ہوئی ہائی وولٹیج تار سے کم از کم 10 میٹر دور رہیں'],
      en: ['Do not touch {who} before the power is off', 'Stay at least 10 metres from a fallen high-voltage line'],
    },
  },

  drowning: {
    icon: 'Waves',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'ڈوبنا', en: 'Drowning' },
    chip: { ur: 'ڈوب گیا', en: 'Drowning' },
    brief: 'Drowning casualty removed from water — breathing being assessed',
    steps: [
      {
        img: 'water-rescue',
        ur: ['خود محفوظ رہ کر نکالیں', 'اگر تیرنا نہیں آتا تو پانی میں نہ کودیں۔ رسی، ڈنڈا یا تیرنے والی کوئی چیز پھینکیں اور مدد کے لیے پکاریں۔'],
        en: ['Rescue without risking yourself', 'Do not jump in unless you are a trained swimmer. Throw a rope, stick or anything that floats and shout for help.'],
        hi: 'ख़ुद महफ़ूज़ रहकर निकालें। अगर तैरना नहीं आता तो पानी में ना कूदें। रस्सी, डंडा या तैरने वाली कोई चीज़ फेंकें और मदद के लिए पुकारें।',
      },
      {
        img: 'airway-head-tilt',
        ur: ['پیٹھ کے بل لٹا کر سر جھکائیں', 'پانی سے نکال کر سخت جگہ پر پیٹھ کے بل لٹائیں۔ سر پیچھے جھکا کر ٹھوڑی اوپر اٹھائیں۔'],
        en: ['Lay on the back, tilt the head', 'Once out of the water, lay them on their back on firm ground. Tilt the head back and lift the chin.'],
        hi: 'पीठ के बल लिटाकर सर झुकाएं। पानी से निकालकर सख़्त जगह पर पीठ के बल लिटाएं। सर पीछे झुकाकर ठोड़ी ऊपर उठाएं।',
      },
      {
        img: 'rescue-breaths',
        ur: ['سانس نہ ہو تو 5 سانسیں دیں', 'اگر سانس نہیں چل رہی: ناک بند کریں، اپنا منہ ان کے منہ پر رکھ کر 5 بار سانس پھونکیں — ہر سانس ایک سیکنڈ کی۔'],
        en: ['If not breathing, give 5 breaths', 'If they are not breathing: pinch the nose, seal your mouth over theirs and blow 5 breaths — one second each.'],
        hi: 'सांस ना हो तो पांच सांसें दें। अगर सांस नहीं चल रही: नाक बंद करें, अपना मुंह उनके मुंह पर रखकर पांच बार सांस फूंकें, हर सांस एक सेकंड की।',
      },
      {
        img: 'cpr-check-response',
        ask: 'breathing',
        ur: ['دوبارہ سانس دیکھیں', 'اب دس سیکنڈ سینہ دیکھیں۔ مجھے بتائیں: سانس چل رہی ہے یا نہیں؟'],
        en: ['Check breathing again', 'Now watch the chest for 10 seconds. Tell me: are they breathing or not?'],
        hi: 'दोबारा सांस देखें। अब दस सेकंड सीना देखें। मुझे बताएं: सांस चल रही है या नहीं?',
      },
    ],
    donts: {
      ur: ['پیٹ دبا کر پانی نکالنے کی کوشش نہ کریں', 'اُلٹا نہ لٹکائیں', 'ٹھیک لگے تب بھی ہسپتال ضرور لے جائیں'],
      en: ['Do not press the stomach to push water out', 'Do not hang them upside down', 'Take them to hospital even if they seem fine'],
    },
  },

  road_accident: {
    icon: 'Car',
    severity: 'critical',
    volunteers: true,
    title: { ur: 'سڑک کا حادثہ', en: 'Road accident' },
    chip: { ur: 'حادثہ', en: 'Accident' },
    brief: 'Road traffic accident — casualty kept still, breathing being assessed',
    steps: [
      {
        img: 'scene-safety',
        ur: ['پہلے جگہ محفوظ کریں', 'اپنی حفاظت یقینی بنائیں۔ آنے والی ٹریفک کو روکیں یا اشارہ دیں اور گاڑی کا انجن بند کر دیں۔'],
        en: ['Make the scene safe first', 'Make sure you are safe. Stop or warn oncoming traffic and switch off the vehicle’s engine.'],
        hi: 'पहले जगह महफ़ूज़ करें। अपनी हिफ़ाज़त यक़ीनी बनाएं। आने वाली ट्रैफ़िक को रोकें या इशारा दें और गाड़ी का इंजन बंद कर दें।',
      },
      {
        img: 'head-support',
        ur: ['زخمی کو نہ ہلائیں', 'جب تک آگ یا ٹریفک کا خطرہ نہ ہو، زخمی کو اپنی جگہ سے نہ ہلائیں۔ سر اور گردن کو ہاتھوں سے سہارا دے کر ساکن رکھیں۔ ہیلمٹ نہ اتاریں۔'],
        en: ['Do not move the injured', 'Unless there is danger from fire or traffic, do not move them. Hold the head and neck still with your hands. Do not remove a helmet.'],
        hi: 'ज़ख़्मी को ना हिलाएं। जब तक आग या ट्रैफ़िक का ख़तरा ना हो, ज़ख़्मी को अपनी जगह से ना हिलाएं। सर और गर्दन को हाथों से सहारा देकर साकिन रखें। हेलमेट ना उतारें।',
      },
      {
        img: 'bleeding-direct-pressure',
        ur: ['خون روکیں', 'جہاں سے زیادہ خون بہہ رہا ہو وہاں صاف کپڑا رکھ کر زور سے دبائیں۔'],
        en: ['Stop heavy bleeding', 'Wherever blood is flowing heavily, put a clean cloth on it and press hard.'],
        hi: 'ख़ून रोकें। जहां से ज़्यादा ख़ून बह रहा हो वहां साफ़ कपड़ा रखकर ज़ोर से दबाएं।',
      },
      {
        img: 'cpr-check-response',
        ask: 'breathing',
        ur: ['ہوش اور سانس دیکھیں', 'زخمی سے بات کریں۔ اگر جواب نہ دے تو دس سیکنڈ سینہ دیکھیں۔ مجھے بتائیں: سانس چل رہی ہے یا نہیں؟'],
        en: ['Check response and breathing', 'Talk to them. If there is no answer, watch the chest for 10 seconds. Tell me: are they breathing or not?'],
        hi: 'होश और सांस देखें। ज़ख़्मी से बात करें। अगर जवाब ना दे तो दस सेकंड सीना देखें। मुझे बताएं: सांस चल रही है या नहीं?',
      },
    ],
    donts: {
      ur: ['بازو یا ٹانگ سے پکڑ کر نہ کھینچیں', 'ہیلمٹ نہ اتاریں', 'پانی نہ پلائیں', 'اردگرد ہجوم نہ لگنے دیں'],
      en: ['Do not drag them by an arm or leg', 'Do not remove a helmet', 'Do not give water', 'Keep the crowd back'],
    },
  },
};

export const PROTOCOL_IDS = Object.keys(PROTOCOLS);

// Order shown on the home screen (most time-critical first).
export const QUICK_CHIPS = [
  'collapse', 'cpr', 'choking', 'bleeding', 'road_accident', 'heart_attack',
  'burn', 'stroke', 'fracture', 'seizure', 'electric_shock', 'heatstroke', 'snake_bite', 'drowning',
];

/**
 * The step as it should be shown and spoken for this casualty: wording tailored
 * to the injured body part, {who} filled in. ctx = { who, part } (ids, or null).
 */
export function resolveStep(protocolId, index, ctx) {
  const s = PROTOCOLS[protocolId]?.steps[index];
  if (!s) return null;
  const part = PARTS[ctx?.part];
  const custom = (part && s.tailor && s.tailor({ part: { ...part, key: ctx.part }, zone: part.zone })) || null;
  const pick = (k) => custom?.[k] ?? s[k];
  return {
    ...s,
    img: pick('img'),
    ur: pick('ur').map((t) => fillWho(t, ctx, 'ur')),
    en: pick('en').map((t) => fillWho(t, ctx, 'en')),
    hi: fillWho(pick('hi'), ctx, 'hi'),
  };
}

export function stepSpeech(protocolId, index, ctx) {
  const s = resolveStep(protocolId, index, ctx);
  if (!s) return null;
  return {
    ur: `${s.ur[0]}۔ ${s.ur[1]}`,
    hi: s.hi,
    en: `${s.en[0]}. ${s.en[1]}`,
  };
}

/** The "never do this" list with {who} filled in. */
export function resolveDonts(protocolId, ctx, lang) {
  const d = PROTOCOLS[protocolId]?.donts;
  if (!d) return [];
  const k = d[lang] ? lang : 'en';
  return d[k].map((t) => fillWho(t, ctx, k));
}

// Compact English digest of the library, given to the model so its answers stay
// grounded in the same content the app displays.
export function protocolDigest() {
  return PROTOCOL_IDS.map((id) => {
    const p = PROTOCOLS[id];
    const steps = p.steps.map((_, i) => { const s = resolveStep(id, i, null); return `${i + 1}) ${s.en[0]}: ${s.en[1]}`; }).join(' ');
    return `### ${id} — ${p.title.en} [${p.severity}]\nSteps: ${steps}\nNever: ${resolveDonts(id, null, 'en').join('; ')}`;
  }).join('\n\n');
}
