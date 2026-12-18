import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ambulance, Check, CheckCircle2, FlaskConical, Hospital, LocateFixed, Radio, Undo2, Users, X } from 'lucide-react';
import { SERVICES } from '../data/network.js';
import { etaMinutes, fmtClock, fmtDistance } from '../sim/geo.js';
import { useLang } from '../lib/i18n.jsx';

const STATUS_TONE = {
  sent: 'bg-white/10 text-slate-300',
  accepted: 'bg-safe/20 text-safe',
  assigned: 'bg-sos text-white',
  standby: 'bg-white/10 text-slate-300',
  busy: 'bg-amber/15 text-amber',
};

/** "Send it back": two taps, so a slip of the thumb cannot cancel an ambulance. */
function RecallButton({ onRecall }) {
  const { t } = useLang();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const id = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button
      onClick={() => (armed ? onRecall() : setArmed(true))}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold transition ${armed ? 'bg-sos text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'}`}
    >
      <Undo2 size={13} /> {armed ? t('recallConfirm') : t('recall')}
    </button>
  );
}

function Recalled({ sos }) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200"><Undo2 size={19} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-white">{t('recalled')}</p>
        <p className="tight truncate text-[12px] text-slate-400" dir="ltr">{sos.unit ? `${sos.service.en} · ${sos.unit.plate}` : t('recalledSub')}</p>
      </div>
    </div>
  );
}

function Broadcast({ sos, onRecall }) {
  const { t, pick } = useLang();
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] font-bold text-white">
          <Radio size={16} className="shrink-0 animate-pulse text-sos" /> <span className="truncate">{t('broadcasting')}</span>
        </p>
        <RecallButton onRecall={onRecall} />
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-1.5 lg:grid-cols-1 vshort:grid-cols-2">
        {sos.responses.map((r) => {
          const s = SERVICES[r.service];
          return (
            <li key={r.service} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-2.5 py-1.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-100">{pick(s)}</span>
              <span className="tight hidden text-[11px] tabular-nums text-slate-400 lg:inline" dir="ltr">{fmtDistance(r.distanceM)}</span>
              <motion.span key={r.status} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`tight rounded-full px-2 py-1 text-[10.5px] font-bold ${STATUS_TONE[r.status]}`}>
                {t(`st_${r.status}`)}
              </motion.span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Tracking({ sos, onRecall }) {
  const { t, pick } = useLang();
  const s = sos.service;
  const toHospital = sos.phase === 'transport';
  const done = sos.phase === 'arrived' || sos.phase === 'delivered';
  const title = { enroute: t('enroute'), arrived: t('arrived'), transport: t('transport'), delivered: t('delivered') }[sos.phase];
  const tone = toHospital || done ? '#2EE6A6' : '#FF3B52';
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-950 lg:h-11 lg:w-11 lg:rounded-2xl" style={{ background: tone }}>
          {done ? <CheckCircle2 size={22} /> : toHospital ? <Hospital size={21} /> : <Ambulance size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-white">{title}</p>
          <p className="tight truncate text-[12px] text-slate-300" dir="ltr">
            {toHospital || sos.phase === 'delivered' ? sos.hospital?.name : `${s.en} · ${sos.unit.plate}`}
          </p>
        </div>
        {!done && (
          <div className="shrink-0 text-center">
            <p data-eta className="tight text-[26px] font-extrabold leading-none tabular-nums text-white lg:text-[30px]" dir="ltr">
              {etaMinutes(sos.etaSec)}<span className="ms-1 text-[13px] font-bold text-slate-300">{t('minShort')}</span>
            </p>
            <p className="tight mt-1 text-[10.5px] font-semibold tabular-nums text-slate-400" dir="ltr">{fmtClock(sos.etaSec)}</p>
          </div>
        )}
      </div>
      {!done && (
        <div className="mt-2 hidden h-1.5 overflow-hidden rounded-full bg-white/10 lg:mt-2.5 lg:block vshort:hidden" dir="ltr">
          <div className="h-full rounded-full transition-[width] duration-500 ease-linear" style={{ width: `${Math.round(sos.progress * 100)}%`, background: tone }} />
        </div>
      )}
      <div className="mt-2 hidden flex-wrap gap-1.5 lg:flex vshort:hidden">
        {sos.responses.map((r) => (
          <span key={r.service} className={`tight flex items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] font-bold ${STATUS_TONE[r.status]}`}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: SERVICES[r.service].color }} />
            {pick(SERVICES[r.service])} · {t(`st_${r.status}`)}
          </span>
        ))}
      </div>
      {sos.brief && sos.phase === 'enroute' && (
        <p className="tight mt-2 hidden rounded-xl bg-white/[0.05] px-2.5 py-1.5 text-[11.5px] text-slate-300 lg:block vshort:hidden" dir="ltr">
          <span className="font-bold text-slate-400">{t('briefSent')}:</span> {sos.brief}
        </p>
      )}
      {sos.phase === 'enroute' && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[11.5px] text-slate-400 narrow:hidden">{t('recallHint')}</p>
          <RecallButton onRecall={onRecall} />
        </div>
      )}
    </div>
  );
}

function VolunteerRow({ vol }) {
  const { t, pick } = useLang();
  if (vol.phase === 'notified') {
    return (
      <p className="flex items-center gap-2 text-[12.5px] font-semibold text-amber">
        <Users size={15} className="animate-pulse" /> {t('volNotified')}
      </p>
    );
  }
  const v = vol.volunteer;
  const here = vol.phase === 'arrived';
  return (
    <div className="flex items-center gap-2.5">
      <span className={`tight grid h-7 w-7 shrink-0 place-items-center lg:h-9 lg:w-9 rounded-full text-[11px] font-extrabold text-ink-950 ${here ? 'bg-safe' : 'bg-amber'}`}>{v.initials}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-white">{pick(v)} <span className="font-medium text-slate-400">— {here ? t('volHere') : t('volComing')}</span></p>
        <p className="hidden truncate text-[11.5px] text-slate-400 lg:block">{pick(v.skill)}</p>
      </div>
      {here ? <Check size={18} className="text-safe" strokeWidth={3} /> : <span className="tight text-[17px] font-extrabold tabular-nums text-amber" dir="ltr">{fmtClock(vol.etaSec)}</span>}
    </div>
  );
}

/** Status cards and controls floating over the map. */
export default function MapOverlay({ dispatch, onRecenter, onRecall, onTour, approx }) {
  const { t, dir } = useLang();
  const { sos, vol, net, hospitals, speed, setSpeed } = dispatch;
  const [menu, setMenu] = useState(false);
  const active = sos.phase !== 'idle' || vol.phase !== 'idle';

  return (
    <div className="pointer-events-none absolute inset-0 z-[500] flex flex-col justify-between p-3" dir="ltr">
      <div className="flex flex-col items-stretch gap-2 lg:items-end">
        <AnimatePresence mode="popLayout">
          {!active && (
            <motion.div key="idle" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} dir={dir} className="glass pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-2xl px-3.5 py-2 text-[12.5px] font-semibold text-slate-200 lg:self-end">
              <span className="flex items-center gap-1.5 text-safe"><span className="h-2 w-2 animate-pulse rounded-full bg-safe" />{t('nearby')}</span>
              <span className="flex items-center gap-1.5"><Ambulance size={14} className="text-sos-soft" /><b className="tight tabular-nums">{net.ambulances.length}</b> {t('ambulances')}</span>
              <span className="flex items-center gap-1.5"><Users size={14} className="text-amber" /><b className="tight tabular-nums">{net.volunteers.length}</b> {t('volunteers')}</span>
              <span className="flex items-center gap-1.5 narrow:hidden"><Hospital size={14} className="text-safe" /><b className="tight tabular-nums">{hospitals.length}</b> {t('hospitals')}</span>
            </motion.div>
          )}
          {sos.phase !== 'idle' && (
            <motion.div key="sos" layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} dir={dir} className="glass pointer-events-auto w-full rounded-3xl p-2.5 shadow-glow lg:w-[min(350px,100%)] lg:p-3.5 vshort:p-2.5">
              {sos.phase === 'recalled' ? <Recalled sos={sos} /> : sos.phase === 'broadcasting' ? <Broadcast sos={sos} onRecall={onRecall} /> : <Tracking sos={sos} onRecall={onRecall} />}
              {vol.phase !== 'idle' && <div className="mt-1.5 border-t border-white/10 pt-1.5 lg:mt-2.5 lg:pt-2.5"><VolunteerRow vol={vol} /></div>}
            </motion.div>
          )}
        </AnimatePresence>
        {approx && !active && <p dir={dir} className="glass pointer-events-auto self-start rounded-xl px-3 py-1.5 text-[11px] text-amber lg:self-end">{t('approxLoc')}</p>}
      </div>

      <div className="flex items-end justify-between gap-2" dir="ltr">
        <div className="pointer-events-auto relative">
          <AnimatePresence>
            {menu && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} dir={dir} className="glass absolute bottom-full left-0 mb-2 w-64 rounded-2xl p-3.5 shadow-glow">
                <div className="flex items-start gap-2">
                  <p className="flex-1 text-[12px] text-slate-300">{t('demoNote')}</p>
                  <button onClick={() => setMenu(false)} aria-label={t('close')} className="text-slate-400 hover:text-white"><X size={15} /></button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[12px] font-semibold text-slate-400">{t('simSpeed')}</span>
                  <div className="flex flex-1 gap-1" dir="ltr">
                    {[1, 2, 4].map((v) => (
                      <button key={v} onClick={() => setSpeed(v)} className={`tight flex-1 rounded-lg py-1.5 text-[12px] font-bold ${speed === v ? 'bg-white text-ink-950' : 'bg-white/10 text-slate-200'}`}>{v}×</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => { setMenu(false); onTour(); }} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 text-[12px] font-bold text-slate-100 hover:bg-white/15">{t('replayTour')}</button>
                <a href="/first-aid/CREDITS.md" target="_blank" rel="noreferrer" className="mt-2 block text-center text-[11px] text-slate-400 underline hover:text-white">{t('credits')}</a>
              </motion.div>
            )}
          </AnimatePresence>
          <button onClick={() => setMenu((m) => !m)} className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-amber" dir={dir}>
            <FlaskConical size={13} /> {t('demoBadge')}
          </button>
        </div>
        <button onClick={onRecenter} aria-label={t('recenter')} title={t('recenter')} className="glass pointer-events-auto mb-4 grid h-10 w-10 place-items-center rounded-full text-slate-100 hover:text-sky lg:mb-0">
          <LocateFixed size={18} />
        </button>
      </div>
    </div>
  );
}
