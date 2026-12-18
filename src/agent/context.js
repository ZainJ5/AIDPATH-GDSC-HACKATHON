// What the caller has told us about the casualty: who it is and which part of
// the body is hurt. The first-aid text is tailored with it, so the agent talks
// about "your father's leg" instead of a generic "the injured area", and never
// asks for something it has already been told.
import { hasWord, norm } from './text.js';

// ur / hi are the oblique forms (used before کو، پر، سے، کا); nom / hiNom are the
// plain forms where they differ. f = grammatically feminine in Urdu.
// zone groups parts that get the same first-aid wording.
export const PARTS = {
  finger: { ur: 'انگلی', hi: 'उंगली', en: 'finger', f: true, zone: 'arm', words: ['انگلی', 'انگلیاں', 'انگلیوں', 'انگوٹھا', 'انگوٹھے', 'ungli', 'finger', 'fingers', 'thumb'] },
  wrist: { ur: 'کلائی', hi: 'कलाई', en: 'wrist', f: true, zone: 'arm', words: ['کلائی', 'kalai', 'wrist'] },
  elbow: { ur: 'کہنی', hi: 'कोहनी', en: 'elbow', f: true, zone: 'arm', words: ['کہنی', 'kohni', 'elbow'] },
  shoulder: { ur: 'کندھے', nom: 'کندھا', hi: 'कंधे', hiNom: 'कंधा', en: 'shoulder', f: false, zone: 'arm', words: ['کندھا', 'کندھے', 'kandha', 'kandhe', 'shoulder'] },
  hand: { ur: 'ہاتھ', hi: 'हाथ', en: 'hand', f: false, zone: 'arm', words: ['ہاتھ', 'ہاتھوں', 'ہتھیلی', 'hath', 'haath', 'hand', 'hands', 'palm'] },
  arm: { ur: 'بازو', hi: 'बाज़ू', en: 'arm', f: false, zone: 'arm', words: ['بازو', 'بازوؤں', 'bazu', 'bazoo', 'baazu', 'arm', 'arms', 'forearm'] },
  knee: { ur: 'گھٹنے', nom: 'گھٹنا', hi: 'घुटने', hiNom: 'घुटना', en: 'knee', f: false, zone: 'leg', words: ['گھٹنا', 'گھٹنے', 'ghutna', 'ghutne', 'knee'] },
  ankle: { ur: 'ٹخنے', nom: 'ٹخنہ', hi: 'टख़ने', hiNom: 'टख़ना', en: 'ankle', f: false, zone: 'leg', words: ['ٹخنہ', 'ٹخنے', 'ٹخنا', 'takhna', 'takhne', 'ankle'] },
  thigh: { ur: 'ران', hi: 'रान', en: 'thigh', f: true, zone: 'leg', words: ['ران', 'thigh'] },
  foot: { ur: 'پاؤں', hi: 'पांव', en: 'foot', f: false, zone: 'leg', words: ['پاؤں', 'پاوں', 'پیر', 'پیروں', 'ایڑی', 'paon', 'paun', 'pair', 'paer', 'foot', 'feet', 'toe', 'toes', 'heel'] },
  leg: { ur: 'ٹانگ', hi: 'टांग', en: 'leg', f: true, zone: 'leg', words: ['ٹانگ', 'ٹانگیں', 'ٹانگوں', 'پنڈلی', 'tang', 'taang', 'leg', 'legs', 'shin', 'calf'] },
  eye: { ur: 'آنکھ', hi: 'आंख', en: 'eye', f: true, zone: 'head', words: ['آنکھ', 'آنکھیں', 'آنکھوں', 'aankh', 'ankh', 'eye', 'eyes'] },
  face: { ur: 'چہرے', nom: 'چہرہ', hi: 'चेहरे', hiNom: 'चेहरा', en: 'face', f: false, zone: 'head', words: ['چہرہ', 'چہرے', 'منہ', 'گال', 'chehra', 'chehre', 'munh', 'face', 'cheek', 'mouth'] },
  neck: { ur: 'گردن', hi: 'गर्दन', en: 'neck', f: true, zone: 'head', words: ['گردن', 'gardan', 'neck'] },
  head: { ur: 'سر', hi: 'सर', en: 'head', f: false, zone: 'head', words: ['سر', 'ماتھا', 'ماتھے', 'sar', 'head', 'forehead', 'scalp'] },
  chest: { ur: 'سینے', nom: 'سینہ', hi: 'सीने', hiNom: 'सीना', en: 'chest', f: false, zone: 'torso', words: ['سینہ', 'سینے', 'چھاتی', 'پسلی', 'پسلیاں', 'seena', 'seene', 'chhati', 'chest', 'ribs', 'rib'] },
  stomach: { ur: 'پیٹ', hi: 'पेट', en: 'stomach', f: false, zone: 'torso', words: ['پیٹ', 'pet', 'stomach', 'belly', 'abdomen', 'tummy'] },
  back: { ur: 'کمر', hi: 'कमर', en: 'back', f: true, zone: 'torso', words: ['کمر', 'پیٹھ', 'ریڑھ', 'kamar', 'peeth', 'my back', 'his back', 'her back', 'their back', 'the back', 'lower back', 'upper back', 'spine'] },
};

// ur / hi / en name the casualty where the sentence needs an object ("{who} کو
// لٹائیں"); gen is the form used before کا / کی when it differs.
export const WHO = {
  father: { ur: 'والد صاحب', hi: 'वालिद साहब', en: 'your father', words: ['والد', 'ابو', 'ابا', 'ابّا', 'باپ', 'پاپا', 'بابا', 'abbu', 'abu', 'abba', 'walid', 'papa', 'baba', 'father', 'dad', 'daddy'] },
  mother: { ur: 'والدہ', hi: 'वालिदा', en: 'your mother', words: ['والدہ', 'امی', 'اماں', 'ماں', 'ماما', 'ammi', 'ami', 'amma', 'walida', 'maa', 'mama', 'mother', 'mom', 'mum', 'mummy'] },
  grandfather: { ur: 'بزرگ', hi: 'बुज़ुर्ग', en: 'your grandfather', words: ['دادا', 'نانا', 'dada', 'nana', 'grandfather', 'grandpa', 'granddad'] },
  grandmother: { ur: 'بزرگ', hi: 'बुज़ुर्ग', en: 'your grandmother', words: ['دادی', 'نانی', 'dadi', 'nani', 'grandmother', 'grandma', 'granny'] },
  husband: { ur: 'شوہر', hi: 'शौहर', en: 'your husband', words: ['شوہر', 'میاں', 'خاوند', 'shohar', 'husband'] },
  wife: { ur: 'بیوی', hi: 'बीवी', en: 'your wife', words: ['بیوی', 'بیگم', 'اہلیہ', 'biwi', 'begum', 'wife'] },
  brother: { ur: 'بھائی', hi: 'भाई', en: 'your brother', words: ['بھائی', 'بھیا', 'bhai', 'bhaiya', 'brother'] },
  sister: { ur: 'بہن', hi: 'बहन', en: 'your sister', words: ['بہن', 'باجی', 'آپی', 'behan', 'behn', 'baji', 'apa', 'sister'] },
  son: { ur: 'بیٹے', hi: 'बेटे', en: 'your son', words: ['بیٹا', 'بیٹے', 'beta', 'bete', 'son'] },
  daughter: { ur: 'بیٹی', hi: 'बेटी', en: 'your daughter', words: ['بیٹی', 'beti', 'daughter'] },
  child: { ur: 'بچے', hi: 'बच्चे', en: 'the child', words: ['بچہ', 'بچے', 'بچی', 'بچا', 'bacha', 'bachcha', 'bache', 'bachi', 'bachchi', 'child', 'kid', 'baby', 'toddler', 'boy', 'girl'] },
  uncle: { ur: 'انکل', hi: 'अंकल', en: 'your uncle', words: ['چچا', 'ماموں', 'تایا', 'خالو', 'پھوپھا', 'انکل', 'chacha', 'mamu', 'mamoo', 'taya', 'uncle'] },
  aunt: { ur: 'آنٹی', hi: 'आंटी', en: 'your aunt', words: ['خالہ', 'پھوپھو', 'چچی', 'ممانی', 'تائی', 'آنٹی', 'khala', 'phupho', 'chachi', 'aunt', 'aunty', 'auntie'] },
  friend: { ur: 'دوست', hi: 'दोस्त', en: 'your friend', words: ['دوست', 'سہیلی', 'dost', 'friend'] },
  self: { ur: 'خود', hi: 'ख़ुद', en: 'yourself', gen: 'آپ', hiGen: 'आप', words: [] },
};

export const PART_IDS = Object.keys(PARTS);
export const WHO_IDS = Object.keys(WHO);
export const EMPTY_CONTEXT = { who: null, part: null };

// "It happened to me": said outright, or "my" directly before the injured part.
const ME = ['مجھے', 'مجھ کو', 'mujhe', 'mujhay', 'mujh ko', 'i ve', 'i have', 'i m', 'i am', 'i got', 'i cut', 'i burnt', 'i burned', 'i fell', 'i broke'];
const NOT_ME = ['مجھے لگتا', 'مجھے لگ رہا', 'مجھے بتا', 'مجھے نہیں', 'مجھے مدد', 'مجھے سمجھ', 'مجھے پتہ', 'مجھے پتا', 'مجھے ڈر', 'mujhe lagta', 'mujhe bata', 'mujhe nahi', 'mujhe madad', 'i think', 'i m not', 'i am not', 'i have a', 'i m with', 'i am with'];
const MY = ['میرا', 'میری', 'میرے', 'mera', 'meri', 'mere', 'my'];

/**
 * Pull the casualty and the injured body part out of one utterance.
 * `emergency` says the same utterance also named an emergency: only then do
 * we trust "me / my" to mean the caller is the casualty.
 */
export function readContext(raw, { emergency = false } = {}) {
  const t = norm(raw);
  const found = {};
  const part = PART_IDS.find((id) => hasWord(t, PARTS[id].words));
  if (part) found.part = part;
  const who = WHO_IDS.find((id) => hasWord(t, WHO[id].words));
  if (who) found.who = who;
  else if (emergency) {
    const mine = part && MY.some((m) => PARTS[part].words.some((w) => t.includes(` ${norm(m).trim()} ${norm(w).trim()} `)));
    if (mine || (hasWord(t, ME) && !hasWord(t, NOT_ME))) found.who = 'self';
  }
  return found;
}

/** Fill the {who} token of a first-aid sentence. */
export function fillWho(text, ctx, lang) {
  if (!text || !text.includes('{who}')) return text;
  const w = WHO[ctx?.who];
  const fallback = lang === 'ur' ? 'مریض' : lang === 'hi' ? 'मरीज़' : 'the person';
  return text.replaceAll('{who}', w ? w[lang] : fallback);
}

const possessiveEn = (w) => (!w ? 'The' : w === WHO.self ? 'Your' : `${w.en.charAt(0).toUpperCase()}${w.en.slice(1)}’s`);

/**
 * One short sentence that tells the caller we understood them, e.g.
 * "والد صاحب کا ہاتھ جل گیا ہے۔" Returns null when there is nothing specific to say.
 */
export function acknowledgement(protocolId, ctx) {
  const p = PARTS[ctx?.part];
  if (!p) return null;
  const w = WHO[ctx?.who];
  const nom = p.nom || p.ur;
  const hiNom = p.hiNom || p.hi;
  // Possessive before the plain form ("والد صاحب کا ہاتھ") and before the oblique form ("والد صاحب کے ہاتھ سے").
  const of = w ? `${w.gen || w.ur} ${p.f ? 'کی' : 'کا'} ` : '';
  const ofObl = w ? `${w.gen || w.ur} ${p.f ? 'کی' : 'کے'} ` : '';
  const hiOf = w ? `${w.hiGen || w.hi} ${p.f ? 'की' : 'का'} ` : '';
  const hiOfObl = w ? `${w.hiGen || w.hi} ${p.f ? 'की' : 'के'} ` : '';
  const en = `${possessiveEn(w)} ${p.en}`;
  switch (protocolId) {
    case 'burn':
      return {
        ur: `${of}${nom} ${p.f ? 'جل گئی' : 'جل گیا'} ہے۔`,
        hi: `${hiOf}${hiNom} ${p.f ? 'जल गई' : 'जल गया'} है।`,
        en: `${en} is burnt.`,
      };
    case 'bleeding':
      return { ur: `${ofObl}${p.ur} سے خون بہہ رہا ہے۔`, hi: `${hiOfObl}${p.hi} से ख़ून बह रहा है।`, en: `${en} is bleeding.` };
    case 'fracture':
      return { ur: `${ofObl}${p.ur} پر چوٹ لگی ہے۔`, hi: `${hiOfObl}${p.hi} पर चोट लगी है।`, en: `${en} is injured.` };
    case 'snake_bite':
      return { ur: `سانپ نے ${ofObl}${p.ur} پر ڈسا ہے۔`, hi: `सांप ने ${hiOfObl}${p.hi} पर डसा है।`, en: `The snake bit ${en.charAt(0).toLowerCase()}${en.slice(1)}.` };
    default:
      return null;
  }
}

/** What the agent knows, for the model: "patient=father | body_part=leg". */
export function contextLine(ctx) {
  const parts = [];
  if (ctx?.who) parts.push(`patient=${ctx.who}`);
  if (ctx?.part) parts.push(`body_part=${ctx.part}`);
  return parts.join(' | ');
}
