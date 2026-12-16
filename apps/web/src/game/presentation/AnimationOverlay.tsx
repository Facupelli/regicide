import { memo, useCallback, useLayoutEffect, useState } from 'react';
import { useAnimate, type AnimationSequence } from 'motion/react';
import { AnimatedCard } from './AnimatedCard.tsx';
import type { Measure } from './game-presentation.types.ts';
import type { PresentationEntry } from './presentation-state.ts';
import { easing, transformAt } from './motion.ts';
import { appendArrival } from './timelines/animation-milestone.ts';
import { cardSequence } from './timelines/card-sequence.ts';

export const AnimationOverlay = memo(function AnimationOverlay({
  entry,
  measure,
  onArrival,
  onComplete,
  onCancel,
}: {
  entry: PresentationEntry;
  measure: Measure;
  onArrival: (entry: PresentationEntry, key: string) => void;
  onComplete: (entry: PresentationEntry) => void;
  onCancel: (entry: PresentationEntry) => void;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [plan, setPlan] = useState<ReturnType<typeof cardSequence> | null>(null);
  const mounted = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) {
        setPlan(cardSequence(entry.presentation, measure));
      }
    },
    [entry, measure],
  );
  useLayoutEffect(() => {
    if (!plan) {
      return;
    }
    const sequence: AnimationSequence = [];
    plan.flights.forEach(({ from, to, start, end, visibleFrom, fade, appearance }, index) => {
      const element = scope.current.children[index] as HTMLElement;
      const initial = transformAt(from, from);
      if (appearance.recovery !== undefined) {
        sequence.push([
          element,
          { transform: [initial, 'translate(4px, 0px) rotate(5deg) scale(1, 1)', initial] },
          { at: visibleFrom, duration: start - visibleFrom },
        ]);
      }
      sequence.push([
        element,
        { transform: [initial, transformAt(from, to)] },
        { at: start, duration: end - start, ease: easing.travel },
      ]);
      sequence.push([element, { opacity: [0, 1] }, { at: visibleFrom, duration: 0.001 }]);
      sequence.push([element, { opacity: [1, 0] }, { at: end, duration: fade || 0.001 }]);
    });
    let active = true;
    for (const { at, key } of plan.arrivals) {
      appendArrival(sequence, at, () => {
        if (active) {
          onArrival(entry, key);
        }
      });
    }
    if (!sequence.length) {
      onComplete(entry);
      return;
    }
    const controls = animate(sequence);
    void controls.then(
      () => {
        if (active) {
          onComplete(entry);
        }
      },
      () => {
        if (active) {
          onCancel(entry);
        }
      },
    );
    return () => {
      active = false;
      controls.stop();
    };
  }, [entry, plan, measure, scope, animate, onArrival, onComplete, onCancel]);
  return (
    <div
      aria-hidden="true"
      ref={mounted}
      className="pointer-events-none fixed inset-0 z-100 overflow-visible"
    >
      <div ref={scope}>
        {plan?.flights.map(({ appearance, from }, index) => (
          <AnimatedCard key={index} appearance={appearance} geometry={from} />
        ))}
      </div>
    </div>
  );
});
