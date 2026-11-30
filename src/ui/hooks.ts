import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { store } from '../logic/store';
import { parseHash, toHash, type Route } from '../logic/router';

export function useStore() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

export function useRoute(): [Route, (route: Route, opts?: { instant?: boolean }) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) window.location.hash = '#/';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: Route, opts?: { instant?: boolean }) => {
    if (opts?.instant) document.documentElement.dataset.instant = '1';
    const hash = toHash(next);
    if (window.location.hash === hash || (hash === '#/' && (window.location.hash === '' || window.location.hash === '#'))) {
      setRoute(next);
      window.scrollTo(0, 0);
    } else {
      window.location.hash = hash;
    }
    if (opts?.instant) {
      requestAnimationFrame(() => {
        delete document.documentElement.dataset.instant;
      });
    }
  }, []);

  return [route, navigate];
}

export function useMedia(query: string): boolean {
  const [ok, setOk] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const fn = () => setOk(m.matches);
    m.addEventListener('change', fn);
    return () => m.removeEventListener('change', fn);
  }, [query]);
  return ok;
}

export function useReducedMotion(): boolean {
  return useMedia('(prefers-reduced-motion: reduce)');
}
