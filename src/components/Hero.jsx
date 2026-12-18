import { motion } from 'framer-motion';
import { Mic, Phone } from 'lucide-react';
import { PROTOCOLS, QUICK_CHIPS } from '../data/protocols.js';
import { EMERGENCY_NUMBERS } from '../data/network.js';
import { ProtocolIcon } from '../lib/icons.jsx';
import { useLang } from '../lib/i18n.jsx';

export function ProblemChips({ onPick, compact = false }) {
  const { pick } = useLang();
  return (
    <div
      className={
        compact
          ? 'flex flex-wrap gap-2'
          : 'grid grid-flow-col grid-rows-2 auto-cols-max gap-2 overflow-x-auto no-scrollbar pb-1 lg:grid-flow-row lg:grid-rows-none lg:grid-cols-3 lg:overflow-visible'
      }
    >
      {QUICK_CHIPS.map((id) => {
        const p = PROTOCOLS[id];
        const critical = p.severity === 'critical';
        return (
          <button
            key={id}
            onClick={() => onPick(id)}
            className="group flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-800/80 px-2.5 py-1.5 text-start text-[14.5px] font-semibold text-slate-100 transition hover:border-sos/60 hover:bg-ink-700 active:scale-[0.97]"
          >
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${critical ? 'bg-sos/15 text-sos-soft' : 'bg-amber/15 text-amber'}`}>
              <ProtocolIcon name={p.icon} size={17} strokeWidth={2.3} />
            </span>
            <span className="whitespace-nowrap">{pick(p.chip)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CallRow() {
  const { t } = useLang();
  return (
    <div data-tour="call" className="flex items-center gap-2">
      <span className="text-xs font-medium text-slate-400">{t('callDirect')}</span>
      <div className="flex flex-1 gap-2" dir="ltr">
        {EMERGENCY_NUMBERS.map((n) => (
          <a
            key={n.number}
            href={`tel:${n.number}`}
            className="tight flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-ink-800 px-2 py-2 text-sm font-bold text-slate-100 transition hover:border-safe/60 hover:text-safe"
          >
            <Phone size={13} strokeWidth={2.6} />
            <span>{n.number}</span>
            <span className="hidden text-[11px] font-medium text-slate-400 sm:inline vshort:hidden">{n.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** Landing state: one giant button, or pick the problem. */
export default function Hero({ onStart }) {
  const { t } = useLang();
  return (
    <div data-hero className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5 pt-2 thin-scroll short:gap-3 narrow:px-4">
      <div className="animate-rise">
        <h1 className="text-[26px] font-extrabold text-white lg:text-[32px] short:text-[25px] narrow:text-[22px]">{t('heroTitle')}</h1>
        <p className="mt-1 max-w-[46ch] text-[15px] text-slate-300/90 vshort:hidden">{t('heroSub')}</p>
      </div>

      <div className="flex justify-center py-3 short:py-1">
        <button
          data-tour="sos"
          onClick={() => onStart()}
          aria-label={`${t('sosLabel')} — ${t('sosHint')}`}
          className="group relative grid h-44 w-44 shrink-0 place-items-center rounded-full outline-none lg:h-52 lg:w-52 short:h-36 short:w-36 vshort:h-32 vshort:w-32"
        >
          <span className="absolute inset-0 rounded-full bg-sos/40 animate-ring" />
          <span className="absolute inset-0 rounded-full bg-sos/30 animate-ring [animation-delay:0.75s]" />
          <span className="absolute inset-0 rounded-full bg-sos/20 animate-ring [animation-delay:1.5s]" />
          <motion.span
            whileTap={{ scale: 0.93 }}
            whileHover={{ scale: 1.03 }}
            className="relative grid h-full w-full place-items-center rounded-full bg-gradient-to-b from-sos-soft via-sos to-sos-deep shadow-sos animate-breathe"
          >
            <span className="flex flex-col items-center text-white">
              <Mic size={34} strokeWidth={2.4} />
              <span className="mt-1 text-[34px] font-extrabold lg:text-[40px] short:mt-0 short:text-[27px]">{t('sosLabel')}</span>
              <span className="text-[13px] font-semibold text-white/85 short:text-[12px]">{t('sosHint')}</span>
            </span>
          </motion.span>
        </button>
      </div>

      <div data-tour="chips" className="space-y-2">
        <p className="text-xs font-semibold text-slate-400">{t('orPick')}</p>
        <ProblemChips onPick={onStart} />
      </div>

      <div className="mt-auto pt-1">
        <CallRow />
      </div>
    </div>
  );
}
