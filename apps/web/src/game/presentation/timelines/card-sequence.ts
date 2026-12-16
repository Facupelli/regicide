import type { Card } from '@regicide/protocol';
import type { Appearance } from '../AnimatedCard.tsx';
import { centeredAt, type CardGeometry } from '../card-geometry.ts';
import {
  gamePresentationAnchor as anchor,
  type Measure,
  type PreparedGamePresentation,
  type PreparedDiamondCardsDrawn,
  type PreparedHeartsRecovery,
} from '../game-presentation.types.ts';
import {
  attackImpactMotion,
  dealTiming,
  duration,
  enemyDepartureMotion,
  playArrival,
  recoveryMilestone,
  recoveryMotion,
  stagger,
} from '../motion.ts';

type Flight = {
  from: CardGeometry;
  to: CardGeometry;
  start: number;
  end: number;
} & (
  | { kind: 'placement' | 'damageDiscard'; card: Card; arrivalKey: string | undefined }
  | { kind: 'enemyDeparture'; card: Card; artworkHold: number; arrivalKey: 'enemy' }
  | { kind: 'transfer'; appearance: Appearance; visibleFrom: number; fade: number }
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

export function cardSequence(
  presentation: PreparedGamePresentation,
  measure: Measure,
  impactArrival?: string,
  holdForImpact = false,
) {
  const flights: Flight[] = [];
  const battlefield: Flight[] = [];
  const arrivals: { key: string; at: number; timing?: 'end' }[] = [];
  const discard = measure(anchor.discard);
  const tavern = measure(anchor.tavern);
  function fly(
    appearance: Appearance,
    source: CardGeometry | null,
    destination: CardGeometry | null,
    start: number,
    end: number,
    visibleFrom = start,
    fade = 0,
    layer = flights,
  ) {
    const from = source ?? destination;
    const to = destination ?? source;
    if (from && to) {
      layer.push({ kind: 'transfer', appearance, from, to, start, end, visibleFrom, fade });
    }
  }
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
      const cleanup = stagger(at, battleCards.length, duration.flight);
      battleCards.forEach(({ card, source, newlyPlayed, covered }, index) => {
        const playedIndex = playedCards.findIndex((entry) => entry.card.id === card.id);
        const position = newlyPlayed ? (landings.get(card.id) ?? null) : source;
        if (position) {
          fly(
            {
              card,
              played: true,
              covered: !newlyPlayed && covered,
            },
            position,
            discard,
            cleanup.departure(index),
            cleanup.arrival(index),
            newlyPlayed ? play.arrival(playedIndex) : 0,
            0.1,
            battlefield,
          );
        }
        arrivals.push({ key: `cleanup:${index}`, at: cleanup.arrival(index) });
      });
      break;
    }
  }
  return { flights: [...battlefield, ...flights], arrivals };
}
