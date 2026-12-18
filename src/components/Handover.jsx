import { motion } from 'framer-motion';
import { Check, CheckCircle2, Map, Share2 } from 'lucide-react';
import { PROTOCOLS } from '../data/protocols.js';
import { fmtClock } from '../sim/geo.js';
import { useLang } from '../lib/i18n.jsx';

const clock = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Shown when the ambulance arrives: a summary the bystander can show the crew. */
export default function Handover({ agent, sos, onDismiss }) {
  const { t, pick, dir } = useLang();
  const p = agent.guide && PROTOCOLS[agent.guide.id];
  const arrivedAt = agent.log.find((l) => l.kind === 'arrived')?.at || Date.now();
  const stepsDone = p ? (agent.guide.done ? p.steps.length : agent.guide.step + 1) : 0;
  const events = agent.log.filter((l) => l.kind !== 'start');

  // The crew reads English paperwork, so the shared summary is in English.
  const summary = [
    'AidPath handover',
    `Case: ${p ? p.title.en : 'Emergency'}${agent.brief ? ` — ${agent.brief}` : ''}`,
    `Call started ${clock(agent.startedAt)}, ambulance on scene ${clock(arrivedAt)}`,
    p ? `First aid: ${p.title.en}, ${stepsDone}/${p.steps.length} steps` : null,
    agent.seen ? `Camera: ${agent.seen}` : null,
    ...events.map((l) => `${clock(l.at)}  ${l.en}`),
  ].filter(Boolean).join('\n');

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'AidPath handover', text: summary });
      else window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, '_blank', 'noopener');
    } catch { /* share sheet dismissed */ }
  };

  const Row = ({ label, children }) => (
    <div className="flex items-baseline gap-3 border-b border-white/[0.07] py-2 last:border-0">
      <dt className="w-28 shrink-0 text-xs font-semibold text-slate-400">{label}</dt>
      <dd className="min-w-0 flex-1 text-[14.5px] font-semibold text-white">{children}</dd>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1500] grid place-items-end bg-black/60 backdrop-blur-sm sm:place-items-center sm:p-6" dir={dir}>
      <motion.div initial={{ y: 60 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 26 }} className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-white/10 bg-ink-800 p-5 shadow-glow thin-scroll sm:max-w-md sm:rounded-[28px]">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-safe text-ink-950"><CheckCircle2 size={26} /></span>
          <div>
            <h2 className="text-[21px] font-extrabold text-white">{t('handoverTitle')}</h2>
            <p className="text-[13px] text-slate-400">{t('handoverSub')}</p>
          </div>
        </div>

        <dl className="mt-4 rounded-2xl bg-black/25 px-4 py-1">
          <Row label={t('hCase')}>{p ? pick(p.title) : '—'}{agent.brief && <span className="tight mt-0.5 block text-xs font-normal text-slate-400" dir="ltr">{agent.brief}</span>}</Row>
          <Row label={t('hResponse')}><span dir="ltr" className="tight">{sos.service?.en} · {sos.unit?.plate}</span></Row>
          <Row label={t('hDuration')}><span dir="ltr" className="tight tabular-nums">{fmtClock((arrivedAt - agent.startedAt) / 1000)}</span></Row>
          {p && <Row label={t('hSteps')}><span className="tight tabular-nums" dir="ltr">{stepsDone}/{p.steps.length}</span> {t('stepsOf')}</Row>}
          {agent.seen && <Row label={t('hSeen')}><span dir="ltr" className="tight text-[13px] font-normal">{agent.seen}</span></Row>}
        </dl>

        <p className="mb-1 mt-4 text-xs font-semibold text-slate-400">{t('hTimeline')}</p>
        <ol className="space-y-1">
          {events.map((l) => (
            <li key={l.id} className="flex items-baseline gap-2.5 text-[13px] text-slate-300">
              <span className="tight shrink-0 text-[11px] tabular-nums text-slate-500" dir="ltr">{clock(l.at)}</span>
              <span>{pick(l)}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <button onClick={share} className="col-span-3 flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-[14.5px] font-extrabold text-ink-950"><Share2 size={17} /> {t('hShare')}</button>
          <button onClick={onDismiss} className="col-span-2 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-ink-700 py-2.5 text-[13.5px] font-bold text-slate-100"><Map size={16} /> {t('hBack')}</button>
          <button onClick={agent.end} className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-ink-700 py-2.5 text-[13.5px] font-bold text-slate-100"><Check size={16} strokeWidth={3} /> {t('hDone')}</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
