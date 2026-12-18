import { useEffect, useState } from 'react';

export function useMedia(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

// Keep in step with the `lg` and `vshort` screens in tailwind.config.js.
const WIDE = '(min-width: 1024px), (orientation: landscape) and (min-width: 640px) and (max-height: 560px)';

/** Side-by-side layout (map beside the panel): desktops and phones held sideways. */
export const useDesktop = () => useMedia(WIDE);
/** Very little height (small phones, landscape): drop everything that is not essential. */
export const useShort = () => useMedia('(max-height: 620px)');
/** The map is wide enough to keep the route clear of the status card beside it. */
export const useRoomy = () => useMedia('(min-width: 1180px)');
