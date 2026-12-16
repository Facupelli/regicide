import { memo, useCallback, useLayoutEffect, useState } from 'react';
import { useAnimate, type AnimationSequence } from 'motion/react';
import { AnimatedCard, PlacementCard } from './AnimatedCard.tsx';
import { placementStyle } from './card-geometry.ts';
import type { Measure } from './game-presentation.types.ts';
import type { PresentationEntry } from './presentation-state.ts';
import { easing, transformAt } from './motion.ts';
import { appendArrival } from './timelines/animation-milestone.ts';
import { cardSequence } from './timelines/card-sequence.ts';

export const AnimationOverlay = memo(function AnimationOverlay({
  entry,
  step,
  measure,
  onArrival,
  onComplete,
  onCancel,
}: {
  entry: PresentationEntry;
  step: number;
  measure: Measure;
  onArrival: (entry: PresentationEntry, key: string) => void;
  onComplete: (entry: PresentationEntry) => void;
  onCancel: (entry: PresentationEntry) => void;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [plan, setPlan] = useState<ReturnType<typeof cardSequence> | null>(null);
  const [landed, setLanded] = useState<ReadonlySet<number>>(() => new Set());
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
    let active = true;
    plan.flights.forEach((flight, index) => {
      const { from, to, start, end } = flight;
      const element = scope.current.children[index] as HTMLElement;
      if (flight.kind !== 'transfer') {
        const origin = placementStyle(from);
        const destination = placementStyle(to);
        sequence.push([
          element,
          {
            left: [origin.left, destination.left],
            top: [origin.top, destination.top],
            width: [origin.width, destination.width],
            height: [origin.height, destination.height],
            transform: [origin.transform, destination.transform],
          },
          { at: start, duration: end - start, ease: easing.travel },
        ]);
        const face = element.querySelector('[data-landing-face]');
        if (face) {
          const crossfade = (end - start) * (flight.kind === 'deal' ? 0.25 : 0.3);
          sequence.push([
            face,
            { opacity: [0, 1] },
            { at: end - crossfade, duration: crossfade, ease: 'linear' },
          ]);
        }
        if (flight.kind === 'deal') {
          if (flight.remote) {
            const fade = (end - start) * 0.2;
            sequence.push([
              element,
              { opacity: [1, 0] },
              { at: end - fade, duration: fade, ease: 'linear' },
            ]);
          }
          return;
        }
        appendArrival(
          sequence,
          end,
          () => {
            if (active) {
              setLanded((current) => new Set(current).add(index));
              if (flight.arrivalKey) {
                onArrival(entry, flight.arrivalKey);
              }
            }
          },
          flight.kind === 'damageDiscard' ? 'end' : 'start',
        );
        return;
      }
      const { visibleFrom, fade, appearance } = flight;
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
    for (const { at, key, timing } of plan.arrivals) {
      appendArrival(
        sequence,
        at,
        () => {
          if (active) {
            onArrival(entry, key);
          }
        },
        timing ?? (entry.presentation.type === 'cardsDiscardedForDamage' ? 'end' : 'start'),
      );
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
  const reached = new Set(entry.milestones.slice(0, step).map(({ key }) => key));
  return (
    <div
      aria-hidden="true"
      ref={mounted}
      className="pointer-events-none fixed inset-0 z-100 overflow-visible"
    >
      <div ref={scope}>
        {plan?.flights.map((flight, index) =>
          flight.kind !== 'transfer' ? (
            <PlacementCard
              key={index}
              card={flight.card}
              kind={flight.kind}
              geometry={flight.from}
              hidden={
                flight.kind === 'deal'
                  ? !reached.has(flight.departureKey) || reached.has(flight.arrivalKey)
                  : landed.has(index)
              }
            />
          ) : (
            <AnimatedCard key={index} appearance={flight.appearance} geometry={flight.from} />
          ),
        )}
      </div>
    </div>
  );
});
