const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/** Distance in metres between two [lat, lng] points. */
export function distance(a, b) {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Point reached from [lat, lng] travelling `metres` on `bearing` degrees. */
export function offset(from, bearing, metres) {
  const d = metres / R;
  const b = rad(bearing);
  const lat1 = rad(from[0]);
  const lng1 = rad(from[1]);
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b));
  const lng2 = lng1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [deg(lat2), deg(lng2)];
}

export function bearing(a, b) {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Cumulative distance along a path; cum[i] is metres from the start to point i. */
export function measure(path) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + distance(path[i - 1], path[i]));
  return cum;
}

/** Position, heading and segment index `metres` along a measured path. */
export function along(path, cum, metres) {
  const total = cum[cum.length - 1];
  const m = Math.max(0, Math.min(total, metres));
  let i = 1;
  while (i < cum.length - 1 && cum[i] < m) i++;
  const a = path[i - 1];
  const b = path[i] || a;
  const span = cum[i] - cum[i - 1] || 1;
  const t = (m - cum[i - 1]) / span;
  return {
    lat: a[0] + (b[0] - a[0]) * t,
    lng: a[1] + (b[1] - a[1]) * t,
    heading: bearing(a, b),
    seg: i,
  };
}

export const fmtDistance = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

/**
 * Whole minutes until arrival, rounded up and never below 1. The status card,
 * the map label and the agent's voice all use this one figure, so what the
 * caller hears is what the caller sees.
 */
export const etaMinutes = (sec) => Math.max(1, Math.ceil(Math.max(0, sec) / 60));

export function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
