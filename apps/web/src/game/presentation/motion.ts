import type { CardGeometry } from './card-geometry.ts';

export const duration = {
  selection: 0.14,
  deselection: 0.12,
  redistribution: 0.22,
  flight: 0.32,
  shortFlight: 0.24,
  stagger: 0.055,
  discardFlight: 0.28,
  discardStagger: 0.04,
  discardSequence: 0.52,
  impact: 0.16,
  defeat: 0.42,
  reveal: 0.38,
  recognition: 0.22,
} as const;

export const easing = {
  pickup: [0.2, 0.8, 0.25, 1],
  travel: [0.4, 0, 0.25, 1],
  settle: [0.15, 0.7, 0.3, 1],
  exit: [0.4, 0, 0.8, 0.5],
} as const;

export function transformAt(base: CardGeometry, target: CardGeometry) {
  return `translate(${target.centerX - base.centerX}px, ${target.centerY - base.centerY}px) rotate(${target.rotation}deg) scale(${target.width / base.width}, ${target.height / base.height})`;
}

export function stagger(
  start: number,
  count: number,
  travel: number,
  step: number = duration.stagger,
) {
  const departure = (index: number) => start + index * step;
  const arrival = (index: number) => departure(index) + travel;
  return { departure, arrival, end: count ? arrival(count - 1) : start };
}
