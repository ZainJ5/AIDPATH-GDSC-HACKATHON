// SIMULATED responder network. These units and people do not exist: they are
// placed around the user's real location so the live map, dispatch and tracking
// can be demonstrated before real service integrations are in place.
import { offset } from '../sim/geo.js';

export const SERVICES = {
  r1122: { id: 'r1122', en: 'Rescue 1122', ur: 'ریسکیو 1122', hi: 'रेस्क्यू ग्यारह बाईस', color: '#FF4D5E', phone: '1122' },
  edhi: { id: 'edhi', en: 'Edhi', ur: 'ایدھی', hi: 'ईधी', color: '#34D399', phone: '115' },
  chhipa: { id: 'chhipa', en: 'Chhipa', ur: 'چھیپا', hi: 'छीपा', color: '#FBBF24', phone: '1020' },
  alkhidmat: { id: 'alkhidmat', en: 'Al-Khidmat', ur: 'الخدمت', hi: 'अल-ख़िदमत', color: '#38BDF8', phone: null },
};

// What each service answers when an SOS is broadcast, and after how long (ms).
export const RESPONSE_SCRIPT = [
  { service: 'r1122', at: 1100, status: 'accepted' },
  { service: 'edhi', at: 1800, status: 'accepted' },
  { service: 'chhipa', at: 2500, status: 'busy' },
  { service: 'alkhidmat', at: 3100, status: 'accepted' },
];
export const DECISION_AT = 3800;

const AMBULANCES = [
  { id: 'amb-1', service: 'r1122', plate: 'RES-1122', crew: 'Imran & Saad', bearing: 38, metres: 980 },
  { id: 'amb-2', service: 'edhi', plate: 'EDH-4471', crew: 'Rashid', bearing: 205, metres: 1750 },
  { id: 'amb-3', service: 'alkhidmat', plate: 'AKF-2203', crew: 'Usman & Hamza', bearing: 122, metres: 2150 },
  { id: 'amb-4', service: 'chhipa', plate: 'CHP-0918', crew: 'Naveed', bearing: 298, metres: 2500 },
  { id: 'amb-5', service: 'r1122', plate: 'RES-1187', crew: 'Kashif & Adeel', bearing: 252, metres: 3200 },
  { id: 'amb-6', service: 'edhi', plate: 'EDH-3306', crew: 'Tariq', bearing: 348, metres: 3600 },
];

const VOLUNTEERS = [
  { id: 'vol-1', en: 'Ali Raza', ur: 'علی رضا', hi: 'अली रज़ा', initials: 'AR', skill: { en: 'CPR trained', ur: 'سی پی آر تربیت یافتہ' }, ride: 'bike', bearing: 98, metres: 300 },
  { id: 'vol-2', en: 'Bilal Ahmed', ur: 'بلال احمد', hi: 'बिलाल अहमद', initials: 'BA', skill: { en: 'Has a car · can drive to hospital', ur: 'گاڑی موجود — ہسپتال لے جا سکتے ہیں' }, ride: 'car', bearing: 215, metres: 520 },
  { id: 'vol-3', en: 'Ayesha Khan', ur: 'عائشہ خان', hi: 'आयशा ख़ान', initials: 'AK', skill: { en: 'Medical student', ur: 'میڈیکل کی طالبہ' }, ride: 'foot', bearing: 330, metres: 760 },
  { id: 'vol-4', en: 'Fatima Noor', ur: 'فاطمہ نور', hi: 'फ़ातिमा नूर', initials: 'FN', skill: { en: 'Staff nurse', ur: 'اسٹاف نرس' }, ride: 'foot', bearing: 20, metres: 1050 },
];

export function buildNetwork(center) {
  return {
    ambulances: AMBULANCES.map((a) => ({ ...a, kind: 'ambulance', pos: offset(center, a.bearing, a.metres) })),
    volunteers: VOLUNTEERS.map((v) => ({ ...v, kind: 'volunteer', pos: offset(center, v.bearing, v.metres) })),
    fallbackHospitals: [
      { name: 'District Hospital', pos: offset(center, 160, 2600) },
      { name: 'City Medical Centre', pos: offset(center, 300, 3400) },
    ],
  };
}

export const EMERGENCY_NUMBERS = [
  { label: 'Rescue', number: '1122' },
  { label: 'Edhi', number: '115' },
  { label: 'Chhipa', number: '1020' },
];
