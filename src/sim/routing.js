// Road routes from the public OSRM demo server, plus nearby hospitals from
// OpenStreetMap. Both are best-effort: on any failure the simulation falls back
// to a straight line / placeholder hospital so the demo never stalls.

let queue = Promise.resolve();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function osrm(from, to) {
  const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const data = await res.json();
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) throw new Error('no route');
    return { path: coords.map(([lng, lat]) => [lat, lng]), road: true };
  } finally {
    clearTimeout(timer);
  }
}

/** Route between two [lat, lng] points. urgent requests skip the polite queue. */
export function fetchRoute(from, to, { urgent = false } = {}) {
  const run = () => osrm(from, to).catch(() => ({ path: [from, to], road: false }));
  if (urgent) return run();
  // The demo server asks for at most about one request a second.
  const result = queue.then(run);
  queue = result.then(() => wait(900));
  return result;
}

/** Real hospitals near the user, nearest first. Empty array on failure. */
export async function fetchHospitals(center) {
  const [lat, lng] = center;
  const d = 0.09;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=hospital&viewbox=${lng - d},${lat + d},${lng + d},${lat - d}&bounded=1&limit=8`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = await res.json();
    return data
      .map((h) => ({ name: String(h.display_name || 'Hospital').split(',')[0], pos: [parseFloat(h.lat), parseFloat(h.lon)] }))
      .filter((h) => Number.isFinite(h.pos[0]) && Number.isFinite(h.pos[1]));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
