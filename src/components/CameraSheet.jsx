import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, ImageUp, ScanEye, X } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';

const MAX_SIDE = 960;
const AUTO_SECONDS = 4;

function toJpeg(source, w, h) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

/** Lets the agent see the scene: live camera with auto-capture, or a photo upload. */
export default function CameraSheet({ analyzing, onCapture, onClose }) {
  const { t, dir } = useLang();
  const video = useRef(null);
  const stream = useRef(null);
  const [status, setStatus] = useState('starting'); // starting | live | blocked
  const [shot, setShot] = useState(null);
  const [count, setCount] = useState(AUTO_SECONDS);

  const stop = () => { stream.current?.getTracks().forEach((tr) => tr.stop()); stream.current = null; };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
        if (cancelled) return s.getTracks().forEach((tr) => tr.stop());
        stream.current = s;
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
        setStatus('live');
      } catch {
        if (!cancelled) setStatus('blocked');
      }
      return undefined;
    })();
    return () => { cancelled = true; stop(); };
  }, []);

  const send = useCallback((dataUrl) => {
    setShot(dataUrl);
    stop();
    onCapture(dataUrl.split(',')[1]);
  }, [onCapture]);

  const capture = useCallback(() => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    send(toJpeg(v, v.videoWidth, v.videoHeight));
  }, [send]);

  // Hands are usually busy in an emergency: take the photo automatically.
  useEffect(() => {
    if (status !== 'live' || shot) return undefined;
    if (count <= 0) { capture(); return undefined; }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [status, shot, count, capture]);

  const upload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => { send(toJpeg(img, img.naturalWidth, img.naturalHeight)); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(file);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[2000] grid place-items-center bg-black/80 p-0 backdrop-blur-sm sm:p-6 vshort:p-2" dir={dir}>
      <motion.div initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} className="flex h-full w-full flex-col overflow-hidden bg-ink-900 sm:h-auto sm:max-h-full sm:max-w-xl sm:rounded-3xl sm:border sm:border-white/10 vshort:h-full vshort:max-w-3xl">
        <header className="flex items-center gap-3 px-4 py-3">
          <ScanEye size={20} className="text-sky" />
          <div className="flex-1">
            <p className="text-[15px] font-bold text-white">{t('camTitle')}</p>
            <p className="text-xs text-slate-400">{analyzing ? t('camLooking') : t('camHint')}</p>
          </div>
          <button onClick={onClose} aria-label={t('close')} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X size={18} /></button>
        </header>

        <div className="relative min-h-0 flex-1 bg-black sm:aspect-[4/3] sm:flex-none vshort:aspect-auto vshort:flex-1">
          <video ref={video} playsInline muted className={`h-full w-full object-cover ${shot ? 'hidden' : ''}`} />
          {shot && <img src={shot} alt="" className="h-full w-full object-contain" />}
          {status === 'blocked' && !shot && (
            <div className="absolute inset-0 grid place-items-center p-8 text-center text-sm text-slate-300">{t('camBlocked')}</div>
          )}
          {/* viewfinder corners */}
          {['left-4 top-4 border-l-2 border-t-2', 'right-4 top-4 border-r-2 border-t-2', 'left-4 bottom-4 border-l-2 border-b-2', 'right-4 bottom-4 border-r-2 border-b-2'].map((c) => (
            <span key={c} className={`pointer-events-none absolute h-8 w-8 rounded-sm border-sky ${c}`} />
          ))}
          {(analyzing || (status === 'live' && !shot)) && (
            <span className="pointer-events-none absolute inset-x-4 h-0.5 animate-scan bg-gradient-to-r from-transparent via-sky to-transparent shadow-[0_0_18px_4px_rgba(92,200,255,0.6)]" />
          )}
          {status === 'live' && !shot && count > 0 && (
            <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
              {t('camAuto')} <span className="tight tabular-nums text-sky" dir="ltr">{count}</span>
            </div>
          )}
          {analyzing && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-5 text-center text-[15px] font-bold text-white">{t('camLooking')}</div>
          )}
        </div>

        {!shot && (
          <div className="flex items-center gap-3 p-4">
            <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/10 bg-ink-700 py-3 text-[14px] font-bold text-slate-100 hover:bg-ink-600">
              <ImageUp size={18} /> {t('camUpload')}
              <input type="file" accept="image/*" className="hidden" onChange={upload} />
            </label>
            <button onClick={capture} disabled={status !== 'live'} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sky py-3 text-[14px] font-extrabold text-ink-950 disabled:opacity-40">
              <Camera size={18} /> {t('camCapture')}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
