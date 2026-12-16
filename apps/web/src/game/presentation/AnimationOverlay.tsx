import { memo, useCallback, useLayoutEffect, useState } from 'react';
import { useAnimate, type AnimationSequence } from 'motion/react';
import { AnimatedCard, PlacementCard, RecoveryStack } from './AnimatedCard.tsx';
import { placementStyle } from './card-geometry.ts';
import type { Measure } from './game-presentation.types.ts';
import type { PresentationEntry } from './presentation-state.ts';
import {
  easing,
  recoveryMilestone,
  recoveryMotion,
  recoveryOffset,
  transformAt,
} from './motion.ts';
import { appendArrival } from './timelines/animation-milestone.ts';
import { cardSequence } from './timelines/card-sequence.ts';

export const AnimationOverlay = memo(function AnimationOverlay({
  entry,
  step,
  holdForImpact,
  measure,
  onArrival,
  onComplete,
  onCancel,
}: {
  entry: PresentationEntry;
  step: number;
  holdForImpact: boolean;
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
        setPlan(cardSequence(entry.presentation, measure, entry.impact?.arrival, holdForImpact));
      }
    },
    [entry, measure, holdForImpact],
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
      if (flight.kind === 'recovery') {
        const origin = placementStyle(from);
        const lifted = placementStyle(flight.lifted);
        const destination = placementStyle(to);
        sequence.push(
          [
            element,
            {
              top: [origin.top, lifted.top],
              boxShadow: [recoveryMotion.restShadow, recoveryMotion.liftedShadow],
            },
            { at: start, duration: recoveryMotion.pickup, ease: easing.pickup },
          ],
          [
            element,
            {
              left: [origin.left, destination.left],
              top: [lifted.top, destination.top],
              transform: [origin.transform, destination.transform],
              boxShadow: [recoveryMotion.liftedShadow, recoveryMotion.restShadow],
            },
            { at: flight.travelStart, duration: recoveryMotion.travel, ease: easing.travel },
          ],
        );
        const alignment = recoveryMotion.travel * recoveryMotion.alignmentFraction;
        for (let index = 0; index < flight.visibleCards - 1; index++) {
          sequence.push([
            element.children[index] as HTMLElement,
            { transform: [recoveryOffset(flight.visibleCards - index - 1), recoveryOffset(0)] },
            { at: end - alignment, duration: alignment, ease: easing.travel },
          ]);
        }
        return;
      }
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
          const defaultHold = flight.kind === 'deal' ? 0.75 : 0.7;
          const artworkHold = flight.kind === 'enemyDeparture' ? flight.artworkHold : defaultHold;
          const crossfadeStart = start + (end - start) * artworkHold;
          sequence.push([
            face,
            { opacity: [0, 1] },
            { at: crossfadeStart, duration: end - crossfadeStart, ease: 'linear' },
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
          flight.kind === 'placement' ? 'start' : 'end',
        );
        return;
      }
      const { visibleFrom, fade } = flight;
      const initial = transformAt(from, from);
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
        {plan?.flights.map((flight, index) => {
          if (flight.kind === 'recovery') {
            return (
              <RecoveryStack
                key={index}
                geometry={flight.from}
                visibleCards={flight.visibleCards}
                hidden={
                  !reached.has(recoveryMilestone.departure) ||
                  reached.has(recoveryMilestone.arrival)
                }
              />
            );
          }
          if (flight.kind !== 'transfer') {
            return (
              <PlacementCard
                key={index}
                card={flight.card}
                kind={flight.kind}
                geometry={flight.from}
                hidden={
                  flight.kind === 'deal'
                    ? !reached.has(flight.departureKey) || reached.has(flight.arrivalKey)
                    : landed.has(index) ||
                      (flight.kind === 'enemyDeparture' && !reached.has('departure'))
                }
              />
            );
          }
          return <AnimatedCard key={index} appearance={flight.appearance} geometry={flight.from} />;
        })}
      </div>
    </div>
  );
});
