import { useState, useSyncExternalStore, type ReactNode } from 'react';

import { Preferences } from './preferences-context.ts';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
function subscribe(listener: () => void) {
  motion.addEventListener('change', listener);
  return () => motion.removeEventListener('change', listener);
}

function useSetting(key: string, fallback: boolean) {
  const [enabled, setEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? fallback : stored === 'true';
    } catch {
      return fallback;
    }
  });
  function toggle() {
    setEnabled(!enabled);
    try {
      localStorage.setItem(key, String(!enabled));
    } catch {
      /* Session only when storage is unavailable. */
    }
  }
  return { enabled, toggle };
}

export function PreferenceProvider({ children }: { children: ReactNode }) {
  const previews = useSetting('zonda.previews', true);
  const reduced = useSetting('zonda.reducedMotion', false);
  const systemReduced = useSyncExternalStore(subscribe, () => motion.matches);
  return (
    <Preferences value={{ previews, reduced, systemReduced }}>
      <div
        className={reduced.enabled || systemReduced ? 'contents [&_*]:transition-none' : 'contents'}
      >
        {children}
      </div>
    </Preferences>
  );
}
