import type { CardGeometry } from './card-geometry.ts';

export const duration = {
  selection: 0.14,
  deselection: 0.12,
  redistribution: 0.22,
  flight: 0.32,
  dealFlight: 0.3,
  dealStagger: 0.07,
  dealSequence: 1.1,
  stagger: 0.055,
  discardFlight: 0.28,
  discardStagger: 0.04,
  discardSequence: 0.52,
  impact: 0.16,
  reveal: 0.38,
} as const;

export const easing = {
  pickup: [0.2, 0.8, 0.25, 1],
  travel: [0.4, 0, 0.25, 1],
  settle: [0.15, 0.7, 0.3, 1],
  exit: [0.4, 0, 0.8, 0.5],
} as const;

export const resultTransitionMotion = {
  win: {
    battlefield: [0, 220],
    landscape: [120, 520],
    heading: [300, 620, 10],
    summary: [440, 740, 6],
    actions: [580, 820],
  },
  loss: {
    battlefield: [0, 300],
    landscape: [150, 600],
    heading: [350, 650],
    summary: [480, 780],
    actions: [620, 860],
  },
} as const;

export const turnMotionTiming = { settle: 160, activate: 200 } as const;

export const attackImpactMotion = { pickup: 0.06, reaction: 0.18, health: 0.28 } as const;

export const enemyRevealMotion = {
  travel: 0.32,
  flipStart: 0.24,
  flipHalf: 0.12,
  informationFade: 0.18,
  departure: 'castleDeparture',
  face: 'enemyFace',
} as const;

export const enemyDepartureMotion = {
  recognition: 0.22,
  informationFade: 0.16,
  discard: { travel: 0.36, artworkHold: 0.7 },
  tavern: { travel: 0.46, artworkHold: 0.8 },
} as const;

export const cleanupMotion = {
  gather: 0.18,
  travel: 0.3,
  maxVisibleCards: 3,
  crossfadeFraction: 0.5,
  alignmentFraction: 0.25,
} as const;

export const cleanupArrival = 'cleanup:arrive';

export const shieldEmphasisMotion = { emphasis: 0.1, recovery: 0.22 } as const;

export const playArrival = (index: number) => `play:${index}`;

export const recoveryMotion = {
  pickup: 0.08,
  travel: 0.34,
  lift: 5,
  stackOffset: 2,
  maxVisibleCards: 3,
  alignmentFraction: 0.25,
  restShadow: '0 4px 6px -1px rgb(0 0 0 / 10%), 0 2px 4px -2px rgb(0 0 0 / 10%)',
  liftedShadow: '0 6px 8px -1px rgb(0 0 0 / 15%), 0 3px 5px -2px rgb(0 0 0 / 12%)',
} as const;

export const recoveryMilestone = { departure: 'hearts:depart', arrival: 'hearts:arrive' } as const;

export function stackOffset(layer: number) {
  return layer * recoveryMotion.stackOffset;
}

export function recoveryOffset(layer: number) {
  const offset = stackOffset(layer);
  return `translate(${offset}px, ${offset}px)`;
}

export function transformAt(base: CardGeometry, target: CardGeometry) {
  return `translate(${target.centerX - base.centerX}px, ${target.centerY - base.centerY}px) rotate(${target.rotation}deg) scale(${target.width / base.width}, ${target.height / base.height})`;
}

export function dealTiming(count: number) {
  const step = Math.min(
    duration.dealStagger,
    (duration.dealSequence - duration.dealFlight) / Math.max(1, count - 1),
  );
  const timing = stagger(0, count, duration.dealFlight, step);
  const flights = Array.from({ length: count }, (_, index) => ({
    departure: {
      kind: 'depart' as const,
      index,
      at: timing.departure(index),
      key: `deal:depart:${index}`,
    },
    arrival: {
      kind: 'arrive' as const,
      index,
      at: timing.arrival(index),
      key: `deal:arrive:${index}`,
    },
  }));
  const milestones = flights.flatMap(({ departure, arrival }) => [departure, arrival]);
  milestones.sort((a, b) => a.at - b.at);
  return { flights, milestones, end: timing.end };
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
