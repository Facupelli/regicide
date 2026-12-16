import type { AnimationSequence } from 'motion/react';

export function appendArrival(
  sequence: AnimationSequence,
  at: number,
  arrived: () => void,
  timing: 'start' | 'end' = 'start',
) {
  const duration = 0.001;
  const threshold = timing === 'end' ? 1 : 0.5;
  let fired = false;
  sequence.push([
    (progress: number) => {
      if (!fired && progress >= threshold) {
        fired = true;
        arrived();
      }
    },
    [0, 1],
    { at: timing === 'end' ? at - duration : at, duration, ease: 'linear' },
  ]);
}
