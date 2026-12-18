import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CheckCircle2, HelpCircle, Languages, Plus } from 'lucide-react';
import LiveMap from './components/LiveMap.jsx';
import MapOverlay from './components/MapOverlay.jsx';
import Hero from './components/Hero.jsx';
import Session from './components/Session.jsx';
import CameraSheet from './components/CameraSheet.jsx';
import Handover from './components/Handover.jsx';
import Tour from './components/Tour.jsx';
import { useDispatch } from './sim/useDispatch.js';
import { useAgent } from './agent/useAgent.js';
import { LangProvider, useLang } from './lib/i18n.jsx';
import { useDesktop, useRoomy, useShort } from './lib/useMedia.js';

// Used until (or unless) the browser shares a real position: GIK Institute, Topi.
const FALLBACK_CENTER = [34.0691, 72.6441];

/** One-shot geolocation. A fix that arrives mid-session is ignored so the map never jumps. */
function useLocation(lockedRef) {
  const [geo, setGeo] = useState({ center: FALLBACK_CENTER, approx: false });
  useEffect(() => {
    if (!navigator.geolocation) { setGeo((g) => ({ ...g, approx: true })); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { if (!lockedRef.current) setGeo({ center: [pos.coords.latitude, pos.coords.longitude], approx: false }); },
      () => setGeo((g) => ({ ...g, approx: true })),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  }, [lockedRef]);
  return geo;
}

function Header({ onTour }) {
  const { lang, setLang, t } = useLang();
  return (
    <header className="flex items-center gap-3 px-5 pb-2 pt-4" dir="ltr">
      <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-gradient-to-b from-sos-soft to-sos-deep text-white shadow-sos">
        <Plus size={24} strokeWidth={3.4} />
      </span>
      <div className="tight min-w-0 flex-1">
        <p className="text-[19px] font-extrabold tracking-tight text-white">AidPath</p>
        <p className="truncate text-left text-[11px] font-medium text-slate-400">{t('brandTag')}</p>
      </div>
      <button
        onClick={() => setLang(lang === 'ur' ? 'en' : 'ur')}
        className="tight flex items-center gap-1.5 rounded-full border border-white/10 bg-ink-800 px-3 py-2 text-[12.5px] font-bold text-slate-100 hover:border-sky/50"
        aria-label="Change language"
      >
        <Languages size={15} className="text-sky" />
        {lang === 'ur' ? 'English' : 'اردو'}
      </button>
      <button onClick={onTour} aria-label={t('replayTour')} title={t('replayTour')} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-ink-800 text-slate-300 hover:text-white">
        <HelpCircle size={17} />
      </button>
    </header>
  );
}

function Shell() {
  const { lang, dir, t } = useLang();
  const locked = useRef(false);
  const geo = useLocation(locked);
  const events = useRef(null);
  const dispatch = useDispatch(geo.center, useCallback((type, data) => events.current?.(type, data), []));
  const agent = useAgent({ lang, dispatch, eventsRef: events });
  const desktop = useDesktop();
  const short = useShort();
  const roomy = useRoomy();
  const fitRef = useRef(() => {});

  const idle = agent.phase === 'idle';
  locked.current = !idle;

  const [tour, setTour] = useState(() => !localStorage.getItem('aidpath.tour'));
  const closeTour = useCallback(() => {
    localStorage.setItem('aidpath.tour', '1');
    setTour(false);
    document.querySelector('[data-hero]')?.scrollTo({ top: 0 });
  }, []);
  useEffect(() => { if (!idle && tour) closeTour(); }, [idle, tour, closeTour]);

  const [summaryOpen, setSummaryOpen] = useState(true);
  useEffect(() => { if (agent.phase === 'handover') setSummaryOpen(true); }, [agent.phase]);

  const tracking = dispatch.sos.phase !== 'idle' && dispatch.sos.phase !== 'recalled';
  // Keep the route clear of the status card: beside it on a wide map, below it otherwise.
  const pad = desktop && roomy
    ? { top: 70, left: 70, right: tracking ? 400 : 70, bottom: 70 }
    : desktop && !short
      ? { top: tracking ? 250 : 70, left: 50, right: 50, bottom: 60 }
      : { top: tracking ? 122 : 56, left: 36, right: 36, bottom: 40 };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 lg:flex-row">
      <section data-tour="map" className={`relative shrink-0 transition-[height] duration-500 lg:order-2 lg:!h-auto lg:flex-1 ${idle ? 'h-[32dvh] vshort:h-[27dvh]' : 'h-[36dvh]'}`}>
        <LiveMap dispatch={dispatch} lang={lang} pad={pad} fitRef={fitRef} />
        <MapOverlay dispatch={dispatch} approx={geo.approx} onRecenter={() => fitRef.current()} onRecall={agent.recallAmbulance} onTour={() => setTour(true)} />
      </section>

      <aside dir={dir} className="relative z-[600] -mt-5 flex min-h-0 flex-1 flex-col rounded-t-[28px] border-white/10 bg-ink-900 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] lg:order-1 lg:mt-0 lg:w-[min(470px,56vw)] lg:flex-none lg:rounded-none lg:border-r lg:shadow-none">
        {/* On a phone every row counts once guidance starts, so the brand bar steps aside. */}
        {(idle || (desktop && !short)) ? <Header onTour={() => setTour(true)} /> : <div className="h-4 shrink-0 lg:h-3" />}
        {idle ? (
          <Hero onStart={agent.start} />
        ) : (
          <>
            {agent.phase === 'handover' && !summaryOpen && (
              <button onClick={() => setSummaryOpen(true)} className="mx-4 mb-2 flex items-center justify-center gap-2 rounded-2xl bg-safe py-2.5 text-[14px] font-extrabold text-ink-950">
                <CheckCircle2 size={17} /> {t('handoverTitle')} — {t('handoverSub')}
              </button>
            )}
            <Session agent={agent} sosIdle={agent.phase === 'active' && !tracking} center={geo.center} />
          </>
        )}
      </aside>

      <AnimatePresence>
        {agent.cameraOpen && <CameraSheet key="camera" analyzing={agent.analyzing} onCapture={agent.submitPhoto} onClose={agent.closeCamera} />}
        {agent.phase === 'handover' && summaryOpen && <Handover key="handover" agent={agent} sos={dispatch.sos} onDismiss={() => setSummaryOpen(false)} />}
      </AnimatePresence>

      {tour && idle && <Tour onClose={closeTour} onEmergency={() => { closeTour(); agent.start(); }} />}
    </div>
  );
}

export default function App() {
  const [lang, setLangState] = useState(() => localStorage.getItem('aidpath.lang') || 'ur');
  const setLang = useCallback((l) => { localStorage.setItem('aidpath.lang', l); setLangState(l); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <LangProvider value={{ lang, setLang }}>
      <Shell />
    </LangProvider>
  );
}
