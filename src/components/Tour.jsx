import { useEffect, useLayoutEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HeartHandshake } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';

const STEPS = [
  { target: null, title: 'tourWelcomeT', body: 'tourWelcomeD' },
  { target: 'sos', title: 'tour1T', body: 'tour1D', round: true },
  { target: 'chips', title: 'tour2T', body: 'tour2D' },
  { target: 'map', title: 'tour3T', body: 'tour3D', inset: true },
  { target: 'call', title: 'tour4T', body: 'tour4D' },
];
const CARD_W = 320;

/**
 * First-visit coach marks. A spotlight moves between the real controls with a
 * short explanation beside each. Skippable at every step; tapping the help
 * button through the tour, or the red pill at the top, starts a session at once.
 */
export default function Tour({ onClose, onEmergency }) {
  const { t, dir } = useLang();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const step = STEPS[i];

  useLayoutEffect(() => {
    if (!step.target) { setRect(null); return undefined; }
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) { setRect(null); return undefined; }
    el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const measure = () => {
      const r = el.getBoundingClientRect();
      const pad = step.inset ? -10 : 8;
      setRect({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [step]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' || e.key === 'ArrowRight') setI((n) => (n < STEPS.length - 1 ? n + 1 : (onClose(), n)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const last = i === STEPS.length - 1;
  const next = () => (last ? onClose() : setI(i + 1));
  // Someone in a real emergency may tap the big button straight through the tour.
  const throughToSos = (e) => {
    const hit = document.elementsFromPoint(e.clientX, e.clientY).some((el) => el.closest?.('[data-tour="sos"]'));
    if (hit) onEmergency();
  };

  // Place the card under the target if there is room, otherwise above it,
  // otherwise beside it (the map is taller than the space around it).
  const cardW = Math.min(CARD_W, vw - 24);
  const CARD_H = 230; // roomy estimate, used only to keep the card on screen
  let card = { top: Math.max(56, vh / 2 - 130), left: vw / 2 - cardW / 2 };
  if (rect) {
    const below = vh - (rect.top + rect.height);
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
    if (below > CARD_H) card = { top: rect.top + rect.height + 14, left };
    else if (rect.top > CARD_H) card = { top: rect.top - 14, left, flip: true };
    else card = { top: Math.max(56, Math.min(vh - CARD_H, rect.top + rect.height / 2 - 110)), left: Math.max(12, Math.min(vw - cardW - 12, rect.left + 24)) };
  }

  return (
    <div className="fixed inset-0 z-[3000]" dir={dir}>
      {rect ? (
        <motion.div
          initial={false}
          animate={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          className={`pointer-events-none absolute ring-2 ring-sky ${step.round ? 'rounded-full' : 'rounded-3xl'}`}
          style={{ boxShadow: '0 0 0 9999px rgba(3,6,12,0.82), 0 0 40px 6px rgba(92,200,255,0.45)' }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(3,6,12,0.82)]" />
      )}
      {/* Shield: nothing behind the tour reacts, except the help button itself. */}
      <div className="absolute inset-0" onClick={throughToSos} />

      <button onClick={onEmergency} className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-sos px-4 py-2 text-[13px] font-extrabold text-white shadow-sos">
        {t('tourEmergency')}
      </button>

      <div className="absolute" style={{ top: card.top, left: card.left, width: cardW, transform: card.flip ? 'translateY(-100%)' : undefined }}>
        <motion.div
          key={i}
          initial={{ opacity: 0, y: card.flip ? -8 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
          className="rounded-3xl border border-white/15 bg-ink-800 p-5 shadow-glow"
        >
          {!step.target && (
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sos/15 text-sos-soft"><HeartHandshake size={26} /></span>
          )}
          <h3 className="text-[19px] font-extrabold text-white">{t(step.title)}</h3>
          <p className="mt-1 text-[14.5px] text-slate-300">{t(step.body)}</p>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" dir="ltr">
              {STEPS.map((_, n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? 'w-5 bg-sky' : 'w-1.5 bg-white/20'}`} />)}
            </div>
            <button onClick={onClose} className="px-2 py-1.5 text-[13px] font-semibold text-slate-400 hover:text-white">{t('tourSkip')}</button>
            <button onClick={next} className="rounded-xl bg-white px-4 py-2 text-[13.5px] font-extrabold text-ink-950 hover:bg-slate-100">
              {i === 0 ? t('tourStart') : last ? t('tourDone') : t('tourNext')}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
