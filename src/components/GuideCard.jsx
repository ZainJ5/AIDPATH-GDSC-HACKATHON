import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, HeartPulse, ShieldAlert, Timer, Volume2, X } from 'lucide-react';
import { PROTOCOLS, resolveDonts, resolveStep } from '../data/protocols.js';
import { IMAGES } from '../data/images.js';
import { BPM, startBeat, stopBeat } from '../speech/beat.js';
import { fmtClock } from '../sim/geo.js';
import { ProtocolIcon } from '../lib/icons.jsx';
import { useLang } from '../lib/i18n.jsx';

function Illustration({ slot, icon }) {
  // A step may list several slots, best match first; show the first one we have a picture for.
  const img = [].concat(slot).map((k) => IMAGES[k]).find(Boolean);
  // Tall drawings (the sling, the stroke signs) get a squarer frame so they stay legible.
  const [tall, setTall] = useState(false);
  if (img) {
    return (
      <div className={`relative w-full overflow-hidden rounded-2xl bg-white ${tall ? 'aspect-[5/4]' : 'aspect-[16/9] lg:aspect-[16/10]'}`}>
        <img
          key={img.file}
          src={img.file}
          alt={img.note || ''}
          onLoad={(e) => setTall(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)}
          className="h-full w-full object-contain p-1.5"
          draggable={false}
        />
      </div>
    );
  }
  return (
    <div className="relative grid aspect-[16/9] w-full place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-ink-700 to-ink-800 lg:aspect-[16/10]">
      <span className="absolute h-40 w-40 rounded-full bg-sos/15 blur-2xl" />
      <ProtocolIcon name={icon} size={84} strokeWidth={1.4} className="relative text-sos-soft" />
    </div>
  );
}

function Metronome({ on, onToggle }) {
  const { t } = useLang();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!on) return undefined;
    startBeat(() => setCount((c) => c + 1));
    return stopBeat;
  }, [on]);
  return (
    <button
      onClick={() => onToggle(!on)}
      className="flex w-full items-center gap-3 rounded-2xl border border-sos/40 bg-sos/10 px-4 py-3 text-start"
    >
      <motion.span
        key={count}
        initial={{ scale: on ? 1.35 : 1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sos text-white shadow-sos"
      >
        <HeartPulse size={24} strokeWidth={2.4} />
      </motion.span>
      <span className="flex-1">
        <span className="block text-[15px] font-bold text-white">{t('beat')}</span>
        <span className="tight block text-xs text-slate-300" dir="ltr">
          {BPM} {t('perMin')} · {on ? '▮▮' : '▶'}
        </span>
      </span>
      <span className="tight text-end" dir="ltr">
        <span className="block text-2xl font-extrabold tabular-nums text-white">{count}</span>
        <span className="block text-[10px] text-slate-400">{t('pushes')}</span>
      </span>
    </button>
  );
}

function Countdown({ seconds }) {
  const { t } = useLang();
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const started = Date.now();
    const id = setInterval(() => setLeft(Math.max(0, seconds - (Date.now() - started) / 1000)), 500);
    return () => clearInterval(id);
  }, [seconds]);
  const done = left <= 0;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-sky/30 bg-sky/10 px-4 py-2.5">
      <Timer size={20} className="shrink-0 text-sky" />
      <span className="flex-1 text-sm font-semibold text-slate-100">{done ? t('timeUp') : t('timeLeft')}</span>
      <span className="tight text-2xl font-extrabold tabular-nums text-white" dir="ltr">{fmtClock(left)}</span>
    </div>
  );
}

/** One illustrated first-aid step at a time, with voice-free controls. */
export default function GuideCard({ guide, ctx, metronome, onNav, onAnswer, onEscalate, onMetronome }) {
  const { t, pick, lang, rtl } = useLang();
  const p = PROTOCOLS[guide.id];
  // Wording and picture follow what the caller said: who is hurt, and where.
  const s = resolveStep(guide.id, guide.step, ctx);
  const [title, detail] = s[lang] || s.en;
  const last = guide.step === p.steps.length - 1;
  const Back = rtl ? ChevronRight : ChevronLeft;
  const Fwd = rtl ? ChevronLeft : ChevronRight;

  return (
    <section className="animate-rise overflow-hidden rounded-3xl border border-white/10 bg-ink-800/90 shadow-glow">
      <header className="flex items-center gap-3 px-4 pt-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sos/15 text-sos-soft">
          <ProtocolIcon name={p.icon} size={19} strokeWidth={2.3} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-white">{pick(p.title)}</p>
        </div>
        <span className="tight rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-200" dir="ltr">
          {guide.step + 1} / {p.steps.length}
        </span>
      </header>

      <div className="mt-2 flex gap-1.5 px-4" dir={rtl ? 'rtl' : 'ltr'}>
        {p.steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < guide.step || guide.done ? 'bg-safe' : i === guide.step ? 'bg-sos' : 'bg-white/10'}`} />
        ))}
      </div>

      <div className="p-3 lg:p-4">
        {/* The beat and the clock are what the rescuer acts on, so they sit above the picture. */}
        {(s.metronome || s.timer) && (
          <div className="mb-3">
            {s.metronome && <Metronome on={metronome} onToggle={onMetronome} />}
            {s.timer && <Countdown key={`${guide.id}-${guide.step}`} seconds={s.timer} />}
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${guide.id}-${guide.step}`}
            initial={{ opacity: 0, x: rtl ? -24 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: rtl ? 24 : -24 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-3"
          >
            {/* Words first: the picture must never push the instruction off screen. */}
            <div className="order-2"><Illustration slot={s.img} icon={p.icon} /></div>
            <div className="order-1">
              <h2 className="text-[21px] font-extrabold text-white lg:text-[22px]">{title}</h2>
              <p className="mt-0.5 text-[17px] text-slate-200">{detail}</p>
            </div>
          </motion.div>
        </AnimatePresence>


        {guide.done ? (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-safe/15 py-3 text-[15px] font-bold text-safe">
            <Check size={18} strokeWidth={3} /> {t('allDone')}
          </div>
        ) : s.ask === 'breathing' ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button onClick={() => onAnswer('yes')} className="rounded-2xl bg-safe px-3 py-3.5 text-[15px] font-extrabold text-ink-950 transition active:scale-[0.97]">
              {t('yesBreathing')}
            </button>
            <button onClick={() => onAnswer('no')} className="rounded-2xl bg-sos px-3 py-3.5 text-[15px] font-extrabold text-white transition active:scale-[0.97]">
              {t('noBreathing')}
            </button>
          </div>
        ) : (
          <div className="mt-4 flex items-stretch gap-2.5">
            <button
              onClick={() => onNav('prev')}
              disabled={guide.step === 0}
              aria-label={t('prev')}
              className="grid w-12 place-items-center rounded-2xl border border-white/10 bg-ink-700 text-slate-200 transition enabled:hover:bg-ink-600 disabled:opacity-30"
            >
              <Back size={20} />
            </button>
            <button
              onClick={() => onNav('repeat')}
              aria-label={t('repeat')}
              className="grid w-12 place-items-center rounded-2xl border border-white/10 bg-ink-700 text-slate-200 transition hover:bg-ink-600"
            >
              <Volume2 size={19} />
            </button>
            <button
              onClick={() => onNav('next')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 py-3.5 text-[15px] font-extrabold text-ink-950 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              {last && guide.id === 'cpr' ? t('keepGoing') : t('next')}
              <Fwd size={18} strokeWidth={2.8} />
            </button>
          </div>
        )}

        <div className="mt-3 rounded-2xl border border-sos/25 bg-sos/[0.07] px-3.5 py-2.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-sos-soft">
            <ShieldAlert size={14} /> {t('donts')}
          </p>
          <ul className="mt-1 space-y-0.5">
            {resolveDonts(guide.id, ctx, lang).map((d) => (
              <li key={d} className="flex items-start gap-2 text-[14px] text-slate-200">
                <X size={14} strokeWidth={3} className="mt-[0.55em] shrink-0 text-sos" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>

        {p.escalate && (
          <button
            onClick={onEscalate}
            className="mt-3 w-full rounded-2xl border border-sos/50 px-3 py-2.5 text-[14px] font-bold text-sos-soft transition hover:bg-sos/10"
          >
            {t('collapsed')}
          </button>
        )}
      </div>
    </section>
  );
}
