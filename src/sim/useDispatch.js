import { useCallback, useEffect, useRef, useState } from 'react';
import { buildNetwork, SERVICES, RESPONSE_SCRIPT, DECISION_AT } from '../data/network.js';
import { along, distance, measure, offset } from './geo.js';
import { fetchHospitals, fetchRoute } from './routing.js';

const AMBULANCE_SPEED = 15; // m/s, about 54 km/h
const PATROL_SPEED = 6.5;
const RETURN_SPEED = 11; // a recalled ambulance driving back to its patrol
const RECALL_NOTICE = 6000; // ms the "ambulance sent back" card stays up
const VOLUNTEER_SPEED = { bike: 6.5, car: 10, foot: 2.4 };
const LOAD_TIME = 10000; // ms the ambulance stays on scene before leaving for hospital

const IDLE_SOS = { phase: 'idle', responses: [], unit: null, service: null, route: null, etaSec: 0, totalM: 0, progress: 0, hospital: null, brief: '' };
const IDLE_VOL = { phase: 'idle', notified: [], volunteer: null, route: null, etaSec: 0 };

/**
 * Simulated dispatch network around `center`.
 * Positions change every frame, so they live in a ref (`positions`) that the
 * map reads in its own animation loop; React state only changes on phase
 * changes and twice a second for the ETA.
 *
 * sos.phase: idle -> broadcasting -> enroute -> arrived -> transport -> delivered
 *            broadcasting | enroute -> recalled -> idle   (the caller sent it back)
 * vol.phase: idle -> notified -> enroute -> arrived
 */
export function useDispatch(center, onEvent) {
  const [net, setNet] = useState(() => buildNetwork(center));
  const [hospitals, setHospitals] = useState([]);
  const [sos, setSos] = useState(IDLE_SOS);
  const [vol, setVol] = useState(IDLE_VOL);
  const [speed, setSpeedState] = useState(1);
  const [resetKey, setResetKey] = useState(0);

  const positions = useRef(new Map());
  const movers = useRef(new Map());
  const timers = useRef([]);
  const gen = useRef(0);
  const call = useRef(0); // bumped on every SOS and every recall, so stale timers do nothing
  const volCall = useRef(0);
  const patrols = useRef(new Map()); // patrol movers parked while their unit is on a call
  const speedRef = useRef(1);
  const mission = useRef({ amb: null, vol: null });
  const eventRef = useRef(onEvent);
  const sosRef = useRef(sos);
  const volRef = useRef(vol);
  const netRef = useRef(net);
  const hospitalsRef = useRef(hospitals);
  eventRef.current = onEvent;
  sosRef.current = sos;
  volRef.current = vol;
  netRef.current = net;
  hospitalsRef.current = hospitals;

  const lat = center[0];
  const lng = center[1];

  const later = useCallback((ms, fn) => {
    const g = gen.current;
    timers.current.push(setTimeout(() => { if (g === gen.current) fn(); }, ms));
  }, []);

  const startMover = useCallback((id, path, speedMs, mode, onArrive) => {
    const cum = measure(path);
    movers.current.set(id, { path, cum, total: cum[cum.length - 1], dist: 0, dir: 1, speed: speedMs, mode, onArrive });
    return cum[cum.length - 1];
  }, []);

  // (Re)build the network whenever the user's location or resetKey changes.
  useEffect(() => {
    const g = ++gen.current;
    const here = [lat, lng];
    const n = buildNetwork(here);
    positions.current = new Map();
    movers.current = new Map();
    patrols.current = new Map();
    call.current++;
    volCall.current++;
    mission.current = { amb: null, vol: null };
    [...n.ambulances, ...n.volunteers].forEach((u) => {
      positions.current.set(u.id, { lat: u.pos[0], lng: u.pos[1], heading: u.bearing, seg: 0, moving: false });
    });
    setNet(n);
    setHospitals(n.fallbackHospitals.map((h) => ({ ...h, placeholder: true })));
    setSos(IDLE_SOS);
    setVol(IDLE_VOL);

    // Delayed so React StrictMode's throwaway first mount sends no requests.
    const boot = setTimeout(() => {
      fetchHospitals(here).then((list) => {
        if (g !== gen.current || !list.length) return;
        setHospitals(list.sort((a, b) => distance(here, a.pos) - distance(here, b.pos)).slice(0, 4));
      });
      n.ambulances.forEach((a, i) => {
        const to = offset(a.pos, (a.bearing + 80 + i * 53) % 360, 700);
        fetchRoute(a.pos, to).then((r) => {
          const free = g === gen.current && r.road && mission.current.amb !== a.id && !movers.current.has(a.id) && !patrols.current.has(a.id);
          if (free) startMover(a.id, r.path, PATROL_SPEED, 'patrol');
        });
      });
    }, 1200);

    return () => {
      clearTimeout(boot);
      timers.current.forEach(clearTimeout);
      timers.current = [];
      gen.current++;
    };
  }, [lat, lng, resetKey, startMover]);

  // Animation loop: advance every mover, publish positions, refresh ETAs.
  useEffect(() => {
    let raf;
    let last = performance.now();
    let sinceEta = 0;
    const tick = (now) => {
      const real = Math.min(0.1, (now - last) / 1000);
      last = now;
      const dt = real * speedRef.current;
      movers.current.forEach((m, id) => {
        m.dist += m.speed * dt * m.dir;
        if (m.mode === 'patrol') {
          if (m.dist >= m.total) { m.dist = m.total; m.dir = -1; } else if (m.dist <= 0) { m.dist = 0; m.dir = 1; }
        }
        const p = along(m.path, m.cum, m.dist);
        const done = m.mode === 'mission' && m.dist >= m.total;
        positions.current.set(id, {
          lat: p.lat, lng: p.lng, seg: p.seg,
          heading: m.dir === 1 ? p.heading : (p.heading + 180) % 360,
          moving: !done,
        });
        if (done) {
          movers.current.delete(id);
          m.onArrive?.();
        }
      });
      sinceEta += real;
      if (sinceEta > 0.5) {
        sinceEta = 0;
        const a = movers.current.get(mission.current.amb);
        if (a && a.mode === 'mission') {
          const eta = (a.total - a.dist) / (a.speed * speedRef.current);
          setSos((s) => (s.phase === 'enroute' || s.phase === 'transport' ? { ...s, etaSec: eta, progress: a.dist / a.total } : s));
        }
        const v = movers.current.get(mission.current.vol);
        if (v) {
          const eta = (v.total - v.dist) / (v.speed * speedRef.current);
          setVol((s) => (s.phase === 'enroute' ? { ...s, etaSec: eta } : s));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toHospital = useCallback((unit) => {
    const g = gen.current;
    const here = [lat, lng];
    const hospital = hospitalsRef.current[0];
    if (!hospital) return;
    fetchRoute(here, hospital.pos, { urgent: true }).then((r) => {
      if (g !== gen.current) return;
      const total = startMover(unit.id, r.path, AMBULANCE_SPEED + 1, 'mission', () => {
        setSos((s) => ({ ...s, phase: 'delivered', etaSec: 0, progress: 1 }));
        eventRef.current?.('hospital_reached', { hospital });
      });
      setSos((s) => ({ ...s, phase: 'transport', hospital, route: r.path, totalM: total, progress: 0, etaSec: total / ((AMBULANCE_SPEED + 1) * speedRef.current) }));
      eventRef.current?.('transport_started', { hospital });
    });
  }, [lat, lng, startMover]);

  /** Broadcast an SOS to every service. Returns false if one is already active. */
  const dispatch = useCallback((brief = '') => {
    const phase = sosRef.current.phase;
    if (phase !== 'idle' && phase !== 'recalled') {
      if (brief) setSos((s) => ({ ...s, brief }));
      return false;
    }
    const g = gen.current;
    const c = ++call.current;
    const here = [lat, lng];
    const fleet = netRef.current.ambulances;
    const posOf = (u) => { const p = positions.current.get(u.id); return p ? [p.lat, p.lng] : u.pos; };

    const responses = RESPONSE_SCRIPT.map((r) => {
      const nearest = fleet.filter((a) => a.service === r.service).sort((a, b) => distance(here, posOf(a)) - distance(here, posOf(b)))[0];
      return { service: r.service, status: 'sent', final: r.status, unitId: nearest.id, distanceM: distance(here, posOf(nearest)) * 1.3 };
    });
    const winner = responses.filter((r) => r.final === 'accepted').sort((a, b) => a.distanceM - b.distanceM)[0];
    const unit = fleet.find((a) => a.id === winner.unitId);

    // The chosen crew pulls over to take the call; route them from where they are.
    const parked = movers.current.get(unit.id);
    if (parked?.mode === 'patrol') patrols.current.set(unit.id, parked);
    movers.current.delete(unit.id);
    mission.current.amb = unit.id;
    const routeReady = fetchRoute(posOf(unit), here, { urgent: true });

    const next = { ...IDLE_SOS, phase: 'broadcasting', responses, brief, startedAt: Date.now() };
    sosRef.current = next;
    setSos(next);
    RESPONSE_SCRIPT.forEach((r) => {
      later(r.at, () => {
        if (c !== call.current) return;
        setSos((s) => ({ ...s, responses: s.responses.map((x) => (x.service === r.service ? { ...x, status: r.status } : x)) }));
      });
    });
    later(DECISION_AT, async () => {
      const r = await routeReady;
      if (g !== gen.current || c !== call.current) return;
      const path = distance(r.path[r.path.length - 1], here) > 40 ? [...r.path, here] : r.path;
      const total = startMover(unit.id, path, AMBULANCE_SPEED, 'mission', () => {
        setSos((s) => ({ ...s, phase: 'arrived', etaSec: 0, progress: 1 }));
        eventRef.current?.('ambulance_arrived', { unit });
        later(LOAD_TIME / speedRef.current, () => { if (c === call.current) toHospital(unit); });
      });
      const etaSec = total / (AMBULANCE_SPEED * speedRef.current);
      const service = SERVICES[unit.service];
      const assigned = (s) => ({
        ...s, phase: 'enroute', unit, service, route: path, totalM: total, etaSec, progress: 0,
        responses: s.responses.map((x) => (x.service === unit.service ? { ...x, status: 'assigned' } : x.status === 'accepted' ? { ...x, status: 'standby' } : x)),
      });
      sosRef.current = assigned(sosRef.current);
      setSos(assigned);
      eventRef.current?.('assigned', { unit, service, etaSec, distanceM: total });
    });
    return true;
  }, [lat, lng, later, startMover, toHospital]);

  /** Ping nearby volunteers; the nearest one accepts and heads over. */
  const alertVolunteers = useCallback(() => {
    if (volRef.current.phase !== 'idle') return false;
    const g = gen.current;
    const c = ++volCall.current;
    const here = [lat, lng];
    const sorted = [...netRef.current.volunteers].sort((a, b) => distance(here, a.pos) - distance(here, b.pos));
    const chosen = sorted[0];
    mission.current.vol = chosen.id;
    const routeReady = fetchRoute(chosen.pos, here, { urgent: true });
    const next = { ...IDLE_VOL, phase: 'notified', notified: sorted.slice(0, 3).map((v) => v.id) };
    volRef.current = next;
    setVol(next);
    later(2400, async () => {
      const r = await routeReady;
      if (g !== gen.current || c !== volCall.current) return;
      // Car routing sends someone 300 m away on long one-way detours; a volunteer on
      // foot or a bike cuts through lanes, so fall back to the direct line then.
      const direct = distance(chosen.pos, here);
      const roadLen = measure(r.path).pop();
      const sensible = r.road && roadLen < direct * 2.2 + 150;
      const path = !sensible ? [chosen.pos, here] : distance(r.path[r.path.length - 1], here) > 25 ? [...r.path, here] : r.path;
      const v = VOLUNTEER_SPEED[chosen.ride];
      const total = startMover(chosen.id, path, v, 'mission', () => {
        setVol((s) => ({ ...s, phase: 'arrived', etaSec: 0 }));
        eventRef.current?.('volunteer_arrived', { volunteer: chosen });
      });
      const etaSec = total / (v * speedRef.current);
      setVol((s) => ({ ...s, phase: 'enroute', volunteer: chosen, route: path, etaSec }));
      eventRef.current?.('volunteer_accepted', { volunteer: chosen, etaSec, distanceM: total });
    });
    return true;
  }, [lat, lng, later, startMover]);

  /** Drive a unit back the way it came, then let it carry on with what it was doing before. */
  const sendBack = useCallback((id, speedMs) => {
    const resume = () => {
      const patrol = patrols.current.get(id);
      patrols.current.delete(id);
      if (patrol) movers.current.set(id, patrol);
    };
    const m = movers.current.get(id);
    const p = positions.current.get(id);
    const back = m && p ? [[p.lat, p.lng], ...m.path.slice(0, p.seg).reverse()] : [];
    movers.current.delete(id);
    if (back.length > 1 && measure(back).pop() > 5) startMover(id, back, speedMs, 'mission', resume);
    else resume();
  }, [startMover]);

  /**
   * The caller no longer needs the ambulance: stand every service down and turn
   * the assigned unit (and any volunteer on the way) around.
   * Returns 'recalled', 'too_late' (already on scene) or 'none' (nothing was sent).
   */
  const recall = useCallback(() => {
    const s = sosRef.current;
    if (s.phase === 'idle' || s.phase === 'recalled') return 'none';
    if (s.phase !== 'broadcasting' && s.phase !== 'enroute') return 'too_late';
    const c = ++call.current;
    const id = mission.current.amb;
    mission.current.amb = null;
    if (id) sendBack(id, RETURN_SPEED);
    const next = { ...IDLE_SOS, phase: 'recalled', unit: s.unit, service: s.service };
    sosRef.current = next;
    setSos(next);

    const v = volRef.current;
    if (v.phase === 'notified' || v.phase === 'enroute') {
      volCall.current++;
      const vid = mission.current.vol;
      mission.current.vol = null;
      if (vid && v.phase === 'enroute') sendBack(vid, VOLUNTEER_SPEED[v.volunteer?.ride] || 2.4);
      volRef.current = IDLE_VOL;
      setVol(IDLE_VOL);
    }
    later(RECALL_NOTICE, () => {
      if (c !== call.current) return;
      sosRef.current = IDLE_SOS;
      setSos(IDLE_SOS);
    });
    eventRef.current?.('recalled', { unit: s.unit, service: s.service });
    return 'recalled';
  }, [later, sendBack]);

  /** Seconds until the ambulance arrives, read from the simulation this instant (null if none is moving). */
  const etaNow = useCallback(() => {
    const a = movers.current.get(mission.current.amb);
    return a && a.mode === 'mission' ? (a.total - a.dist) / (a.speed * speedRef.current) : null;
  }, []);
  /** State as of this instant, for callers that cannot wait for the next render. */
  const peek = useCallback(() => ({ sos: sosRef.current, vol: volRef.current }), []);

  const reset = useCallback(() => setResetKey((k) => k + 1), []);
  const setSpeed = useCallback((v) => { speedRef.current = v; setSpeedState(v); }, []);

  return { center, net, hospitals, sos, vol, positions, dispatch, alertVolunteers, recall, etaNow, peek, reset, speed, setSpeed };
}
