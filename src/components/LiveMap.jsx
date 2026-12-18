import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SERVICES } from '../data/network.js';
import { etaMinutes, fmtClock } from '../sim/geo.js';

// Standard OpenStreetMap tiles (no API key), turned into a dark theme by a CSS
// filter on the tile pane (see .map-dark in index.css).
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const icon = (html, size, extra = '') => L.divIcon({ html, className: `mk ${extra}`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

const userIcon = icon('<div class="mk-user"><b></b><b></b><b></b><i></i><em>YOU</em></div>', 22);
const hospitalIcon = icon('<div class="mk-hosp">H</div>', 26);

// Top-down ambulance, nose pointing north; rotated to its heading every frame.
const ambulanceIcon = (a) => {
  const s = SERVICES[a.service];
  return icon(
    `<div class="mk-amb" style="--c:${s.color}">
      <span class="halo"></span>
      <svg class="car" data-rot viewBox="0 0 24 44">
        <rect x="3" y="2" width="18" height="40" rx="5.5" fill="#F8FAFC" stroke="${s.color}" stroke-width="1.6"/>
        <rect x="5.5" y="6" width="13" height="7" rx="2.2" fill="#0B1220"/>
        <rect class="light" x="5" y="15.5" width="14" height="3.2" rx="1.6" fill="${s.color}"/>
        <path d="M10.5 22.5h3v3.5H17v3h-3.5v3.5h-3V29H7v-3h3.5z" fill="#E11D48"/>
        <rect x="6.5" y="37" width="11" height="2.4" rx="1.2" fill="#CBD5E1"/>
      </svg>
      <span class="tag">${s.en}</span>
    </div>`,
    44,
  );
};
const volunteerIcon = (v) => icon(`<div class="mk-vol">${v.initials}</div>`, 30);

function Fleet({ dispatch, lang, pad, fitRef }) {
  const map = useMap();
  const { center, net, hospitals, sos, vol, positions } = dispatch;
  const refs = useRef({ markers: new Map(), user: null, hosp: [] });
  const routes = useRef(null);
  const padRef = useRef(pad);
  padRef.current = pad;

  const fit = (points, maxZoom = 16) => {
    const p = padRef.current;
    try {
      map.flyToBounds(L.latLngBounds(points), {
        paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom], maxZoom, duration: 0.9,
      });
    } catch { /* map not laid out yet */ }
  };

  // Markers for the whole network. Rebuilt only when the network itself changes.
  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    const markers = new Map();
    net.ambulances.forEach((a) => {
      const m = L.marker(a.pos, { icon: ambulanceIcon(a), zIndexOffset: 400 }).addTo(group);
      m.bindTooltip(`${SERVICES[a.service].en} · ${a.plate}`, { className: 'tip', direction: 'top', offset: [0, -18] });
      markers.set(a.id, m);
    });
    net.volunteers.forEach((v) => {
      const m = L.marker(v.pos, { icon: volunteerIcon(v), zIndexOffset: 300 }).addTo(group);
      m.bindTooltip(`${lang === 'en' ? v.en : v.ur} · ${lang === 'en' ? v.skill.en : v.skill.ur}`, { className: 'tip', direction: 'top', offset: [0, -14] });
      markers.set(v.id, m);
    });
    const user = L.marker(center, { icon: userIcon, zIndexOffset: 900, interactive: false }).addTo(group);
    refs.current.markers = markers;
    refs.current.user = user;

    let raf;
    const frame = () => {
      markers.forEach((m, id) => {
        const p = positions.current.get(id);
        if (!p) return;
        m.setLatLng([p.lat, p.lng]);
        const rot = m.getElement()?.querySelector('[data-rot]');
        if (rot) rot.style.transform = `rotate(${p.heading}deg)`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    map.setView(center, map.getZoom(), { animate: false });
    return () => { cancelAnimationFrame(raf); group.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, net]);

  // Hospitals (real ones from OpenStreetMap when the lookup succeeds).
  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    refs.current.hosp = hospitals.map((h) => {
      const m = L.marker(h.pos, { icon: hospitalIcon, zIndexOffset: 100 }).addTo(group);
      m.bindTooltip(h.name, { className: 'tip', direction: 'top', offset: [0, -12] });
      return m;
    });
    return () => group.remove();
  }, [map, hospitals]);

  // Visual state: who is responding, who is on standby, where the patient is going.
  useEffect(() => {
    const { markers, user, hosp } = refs.current;
    const liveAmb = sos.unit?.id;
    const liveVol = vol.volunteer?.id;
    const busy = sos.phase !== 'idle' && sos.phase !== 'recalled';
    user?.getElement()?.classList.toggle('is-sos', busy && sos.phase !== 'delivered');
    markers.forEach((m, id) => {
      const el = m.getElement();
      if (!el) return;
      const isAmb = id.startsWith('amb');
      el.classList.toggle('is-live', (busy && id === liveAmb) || id === liveVol);
      el.classList.toggle('is-dim', Boolean(isAmb ? busy && liveAmb && id !== liveAmb : liveVol && id !== liveVol));
      el.classList.toggle('is-pinged', !isAmb && vol.phase === 'notified' && vol.notified.includes(id));
      m.setZIndexOffset(id === liveAmb ? 800 : id === liveVol ? 700 : isAmb ? 400 : 300);
    });
    hosp.forEach((m, i) => m.getElement()?.classList.toggle('is-target', Boolean(sos.hospital) && i === 0));
  }, [sos.phase, sos.unit, sos.hospital, vol.phase, vol.volunteer, vol.notified, net, hospitals]);

  // Route lines, trimmed behind the vehicle as it moves.
  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    const lines = [];
    const add = (id, path, color, weight) => {
      if (!path) return;
      const glow = L.polyline(path, { color, weight: weight + 8, opacity: 0.18, interactive: false }).addTo(group);
      const core = L.polyline(path, { color, weight, opacity: 0.95, interactive: false, lineCap: 'round' }).addTo(group);
      const flow = L.polyline(path, { color: '#fff', weight: Math.max(2, weight - 2), opacity: 0.9, interactive: false, className: 'route-flow' }).addTo(group);
      lines.push({ id, path, layers: [glow, core, flow] });
    };
    const moving = sos.phase === 'enroute' || sos.phase === 'transport';
    if (moving) add(sos.unit.id, sos.route, sos.phase === 'transport' ? '#2EE6A6' : '#FF3B52', 5);
    if (vol.phase === 'enroute') add(vol.volunteer.id, vol.route, '#FFB627', 3);
    routes.current = lines;
    const timer = setInterval(() => {
      lines.forEach(({ id, path, layers }) => {
        const p = positions.current.get(id);
        if (!p) return;
        const rest = [[p.lat, p.lng], ...path.slice(p.seg)];
        layers.forEach((l) => l.setLatLngs(rest));
      });
    }, 200);
    return () => { clearInterval(timer); group.remove(); };
  }, [map, sos.phase, sos.route, sos.unit, vol.phase, vol.route, vol.volunteer, positions]);

  // Live ETA labels riding on the responding units.
  useEffect(() => {
    const m = refs.current.markers.get(sos.unit?.id);
    if (!m || (sos.phase !== 'enroute' && sos.phase !== 'transport')) return undefined;
    const tip = L.tooltip({ permanent: true, direction: 'right', offset: [20, 0], className: 'tip tip-eta' });
    m.unbindTooltip().bindTooltip(tip).openTooltip();
    return () => { m.unbindTooltip(); };
  }, [sos.unit, sos.phase, net]);
  useEffect(() => {
    const m = refs.current.markers.get(sos.unit?.id);
    if (m?.getTooltip()?.options.permanent) m.setTooltipContent(`${etaMinutes(sos.etaSec)} min`);
  }, [sos.etaSec, sos.unit, sos.phase]);
  useEffect(() => {
    const m = refs.current.markers.get(vol.volunteer?.id);
    if (!m || vol.phase !== 'enroute') return undefined;
    const tip = L.tooltip({ permanent: true, direction: 'left', offset: [-16, 0], className: 'tip tip-vol' });
    m.unbindTooltip().bindTooltip(tip).openTooltip();
    return () => { m.unbindTooltip(); };
  }, [vol.volunteer, vol.phase, net]);
  useEffect(() => {
    const m = refs.current.markers.get(vol.volunteer?.id);
    if (m?.getTooltip()?.options.permanent) m.setTooltipContent(fmtClock(vol.etaSec));
  }, [vol.etaSec, vol.volunteer, vol.phase]);

  // Camera: frame whatever matters in the current phase.
  const view = () => {
    const pts = [center];
    const at = (id) => { const p = positions.current.get(id); return p ? [p.lat, p.lng] : null; };
    if (sos.phase === 'transport' && sos.hospital) return fit([center, sos.hospital.pos, at(sos.unit.id) || center], 15);
    if (sos.phase === 'enroute') pts.push(at(sos.unit.id));
    if (vol.phase === 'enroute') pts.push(at(vol.volunteer.id));
    if (pts.length > 1) return fit(pts.filter(Boolean), 16);
    if (sos.phase === 'broadcasting') return fit(net.ambulances.slice(0, 4).map((a) => at(a.id) || a.pos).concat([center]), 15);
    return fit(net.ambulances.slice(0, 3).map((a) => a.pos).concat(net.volunteers.map((v) => v.pos), [center]), 15);
  };
  fitRef.current = view;
  useEffect(() => {
    const t = setTimeout(view, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sos.phase, vol.phase === 'enroute', net, pad.left, pad.top, pad.right, pad.bottom]);

  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);

  return null;
}

/** Live dark map: you, moving ambulances, volunteers, hospitals and routes. */
export default function LiveMap({ dispatch, lang, pad, fitRef }) {
  return (
    <MapContainer center={dispatch.center} zoom={14} zoomControl={false} className="map-dark h-full w-full" attributionControl>
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} />
      <Fleet dispatch={dispatch} lang={lang} pad={pad} fitRef={fitRef} />
    </MapContainer>
  );
}
