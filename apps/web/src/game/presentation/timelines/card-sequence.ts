import type { Card } from '@regicide/protocol';
import { centeredAt, type CardGeometry } from '../card-geometry.ts';
import {
  gamePresentationAnchor as anchor,
  type Measure,
  type PreparedGamePresentation,
  type PreparedEnemyReveal,
  type PreparedDiamondCardsDrawn,
  type PreparedHeartsRecovery,
} from '../game-presentation.types.ts';
import {
  attackImpactMotion,
  cleanupArrival,
  cleanupMotion,
  dealTiming,
  duration,
  enemyDepartureMotion,
  enemyRevealMotion,
  playArrival,
  recoveryMilestone,
  recoveryMotion,
  stackOffset,
  stagger,
} from '../motion.ts';

export type CleanupLayer = {
  card: Card | null;
  covered: boolean;
  from: CardGeometry;
  gathered: CardGeometry;
  retained: boolean;
};

type Flight = {
  from: CardGeometry;
  to: CardGeometry;
  start: number;
  end: number;
} & (
  | { kind: 'placement' | 'damageDiscard'; card: Card; arrivalKey: string | undefined }
  | { kind: 'enemyDeparture'; card: Card; artworkHold: number; arrivalKey: 'enemy' }
  | { kind: 'enemyReveal'; card: Card }
  | { kind: 'cleanup'; layers: CleanupLayer[]; travelStart: number }
  | { kind: 'recovery'; visibleCards: number; lifted: CardGeometry; travelStart: number }
  | {
      kind: 'deal';
      card: Card | null;
      remote: boolean;
      departureKey: string;
      arrivalKey: string;
    }
);

function groupSlot(target: CardGeometry | null, index: number, count: number) {
  return (
    target && {
      ...target,
      centerX: target.centerX + ((index - (count - 1) / 2) * target.width) / 2,
    }
  );
}

function cleanupFlight(
  cards: { card: Card; covered: boolean; position: CardGeometry | null }[],
  field: CardGeometry | null,
  target: CardGeometry | null,
  discard: CardGeometry | null,
  start: number,
): Flight | null {
  if (!cards.length || !discard) {
    return null;
  }
  const visible = cards.flatMap(({ card, covered, position }) =>
    position ? [{ card, covered, position }] : [],
  );
  const first = visible[0]?.position ?? centeredAt(target, field);
  if (!first) {
    return null;
  }
  const gather = cards.length > 1 && visible.length > 0;
  const from = gather
    ? {
        ...(field ?? first),
        width: Math.min(...visible.map(({ position }) => position.width)),
        height: Math.min(...visible.map(({ position }) => position.height)),
        rotation: 0,
      }
    : first;
  const travelStart = start + (gather ? cleanupMotion.gather : 0);
  const faces = visible.length
    ? visible
    : Array.from({ length: Math.min(cards.length, cleanupMotion.maxVisibleCards) }, () => ({
        card: null,
        covered: false,
        position: first,
      }));
  const layers = faces.map(({ card, covered, position }, index): CleanupLayer => {
    const depth = faces.length - index - 1;
    const offset = stackOffset(Math.min(depth, cleanupMotion.maxVisibleCards - 1));
    const gathered = {
      centerX: from.width / 2 + offset,
      centerY: from.height / 2 + offset,
      width: from.width,
      height: from.height,
      rotation: 0,
    };
    return {
      card,
      covered,
      from: gather
        ? {
            ...position,
            centerX: position.centerX - from.centerX + from.width / 2,
            centerY: position.centerY - from.centerY + from.height / 2,
          }
        : gathered,
      gathered,
      retained: depth < cleanupMotion.maxVisibleCards,
    };
  });
  return {
    kind: 'cleanup',
    from,
    to: discard,
    start,
    end: travelStart + cleanupMotion.travel,
    travelStart,
    layers,
  };
}

export function cardSequence(
  presentation: PreparedGamePresentation | PreparedEnemyReveal,
  measure: Measure,
  impactArrival?: string,
  holdForImpact = false,
) {
  const flights: Flight[] = [];
  const arrivals: { key: string; at: number; timing?: 'end' }[] = [];
  const discard = measure(anchor.discard);
  const tavern = measure(anchor.tavern);
  function place(
    card: Card,
    source: CardGeometry | null,
    destination: CardGeometry | null,
    start: number,
    end: number,
    arrivalKey?: string,
    kind: 'placement' | 'damageDiscard' = 'placement',
  ) {
    const from = source ?? destination;
    const to = destination ?? source;
    if (from && to) {
      flights.push({ kind, card, from, to, start, end, arrivalKey });
    } else if (arrivalKey) {
      arrivals.push({ key: arrivalKey, at: end });
    }
  }
  function hearts(effect: PreparedHeartsRecovery, start: number) {
    if (!effect.recoveredCount) {
      return start;
    }
    const travelStart = start + recoveryMotion.pickup;
    const end = travelStart + recoveryMotion.travel;
    if (discard && tavern) {
      flights.push({
        kind: 'recovery',
        visibleCards: Math.min(effect.recoveredCount, recoveryMotion.maxVisibleCards),
        from: discard,
        lifted: { ...discard, centerY: discard.centerY - recoveryMotion.lift },
        to: tavern,
        start,
        travelStart,
        end,
      });
    }
    arrivals.push(
      { key: recoveryMilestone.departure, at: start },
      { key: recoveryMilestone.arrival, at: end, timing: 'end' },
    );
    return end;
  }
  function deal(effect: PreparedDiamondCardsDrawn, start: number) {
    const timing = dealTiming(effect.recipients.length);
    if (tavern) {
      timing.flights.forEach(({ departure, arrival }, index) => {
        const { id, localCard } = effect.recipients[index]!;
        const remote = id !== effect.localPlayerId;
        const slot = localCard && measure(anchor.card(localCard.id));
        const point =
          measure(remote ? anchor.player(id) : anchor.localHand) ??
          effect.fallbackDestinations[id] ??
          null;
        const to = slot || centeredAt(tavern, point);
        if (to) {
          flights.push({
            kind: 'deal',
            card: slot ? localCard : null,
            remote,
            from: tavern,
            to,
            start: start + departure.at,
            end: start + arrival.at,
            departureKey: departure.key,
            arrivalKey: arrival.key,
          });
        }
      });
    }
    for (const { kind, key, at } of timing.milestones) {
      arrivals.push({ key, at: start + at, ...(kind === 'arrive' && { timing: 'end' }) });
    }
    return start + timing.end;
  }
  switch (presentation.type) {
    case 'cardsPlayed': {
      const { cards } = presentation;
      const timing = stagger(0, cards.length, duration.flight);
      const target = measure(anchor.battleTarget);
      cards.forEach(({ card, source }, index) => {
        const landing =
          measure(anchor.battleCard(card.id)) ?? groupSlot(target, index, cards.length);
        place(
          card,
          source,
          landing,
          timing.departure(index),
          timing.arrival(index),
          playArrival(index),
        );
      });
      if (impactArrival && holdForImpact) {
        arrivals.push({
          key: 'results',
          at: timing.end + attackImpactMotion.health,
          timing: 'end',
        });
      }
      break;
    }
    case 'cardsDiscardedForDamage': {
      const { cards } = presentation;
      const step = Math.min(
        duration.discardStagger,
        (duration.discardSequence - duration.discardFlight) / Math.max(1, cards.length - 1),
      );
      const timing = stagger(0, cards.length, duration.discardFlight, step);
      cards.forEach(({ card, source }, index) => {
        place(
          card,
          source,
          discard,
          timing.departure(index),
          timing.arrival(index),
          `damage:${index}`,
          'damageDiscard',
        );
      });
      break;
    }
    case 'heartsRecovery':
      hearts(presentation, 0);
      break;
    case 'diamondCardsDrawn':
      deal(presentation, 0);
      break;
    case 'enemyReveal': {
      const source = measure(anchor.castle);
      const to = measure(anchor.enemy);
      if (source && to) {
        flights.push({
          kind: 'enemyReveal',
          card: presentation.card,
          from: {
            ...source,
            width: Math.min(source.width, to.width),
            height: Math.min(source.height, to.height),
          },
          to,
          start: 0,
          end: enemyRevealMotion.travel,
        });
        arrivals.push(
          { key: enemyRevealMotion.departure, at: 0 },
          {
            key: enemyRevealMotion.face,
            at: enemyRevealMotion.flipStart + enemyRevealMotion.flipHalf,
            timing: 'end',
          },
        );
      }
      break;
    }
    case 'enemyDefeatSequence': {
      const { playedCards, battleCards, enemy, heartsRecovery, diamondCardsDrawn } = presentation;
      const target = measure(anchor.battleTarget);
      const play = stagger(0, playedCards.length, duration.flight);
      const landings = new Map<string, CardGeometry | null>();
      playedCards.forEach(({ card, source }, index) => {
        const landing = groupSlot(target, index, playedCards.length) ?? source;
        landings.set(card.id, landing);
        place(
          card,
          source,
          landing,
          play.departure(index),
          play.arrival(index),
          index === playedCards.length - 1 ? impactArrival : undefined,
        );
      });
      let cursor = play.end;
      if (heartsRecovery) {
        cursor = hearts(heartsRecovery, cursor);
      }
      if (diamondCardsDrawn) {
        cursor = deal(diamondCardsDrawn, cursor);
      }
      const departure = Math.max(
        cursor,
        play.end + enemyDepartureMotion.recognition,
        impactArrival ? play.end + attackImpactMotion.reaction : play.end,
      );
      const { travel, artworkHold } = enemyDepartureMotion[enemy.destination];
      const at = departure + travel;
      const destination = enemy.destination === 'discard' ? discard : tavern;
      arrivals.push({ key: 'departure', at: departure });
      if (enemy.source && destination) {
        flights.push({
          kind: 'enemyDeparture',
          card: enemy.card,
          from: enemy.source,
          to: destination,
          start: departure,
          end: at,
          artworkHold,
          arrivalKey: 'enemy',
        });
      } else {
        arrivals.push({ key: 'enemy', at, timing: 'end' });
      }
      if (battleCards.length) {
        const cleanup = cleanupFlight(
          battleCards.map(({ card, covered }) => ({
            card,
            covered,
            position: landings.has(card.id)
              ? (landings.get(card.id) ?? null)
              : measure(anchor.battleCard(card.id), anchor.battleField),
          })),
          measure(anchor.battleField),
          target,
          discard,
          at,
        );
        if (cleanup) {
          flights.push(cleanup);
        }
        arrivals.push({ key: cleanupArrival, at: cleanup?.end ?? at, timing: 'end' });
      }
      break;
    }
  }
  return { flights, arrivals };
}
