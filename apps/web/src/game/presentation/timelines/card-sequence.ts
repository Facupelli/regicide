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
import { duration, stagger } from '../motion.ts';

type Flight = {
  from: CardGeometry;
  to: CardGeometry;
  start: number;
  end: number;
} & (
  | { kind: 'placement'; card: Card; arrivalKey: string | undefined }
  | { kind: 'transfer'; appearance: Appearance; visibleFrom: number; fade: number }
);

export function cardSequence(presentation: PreparedGamePresentation, measure: Measure) {
  const flights: Flight[] = [];
  const battlefield: Flight[] = [];
  const arrivals: { key: string; at: number }[] = [];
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
  ) {
    const from = source ?? destination;
    const to = destination ?? source;
    if (from && to) {
      flights.push({ kind: 'placement', card, from, to, start, end, arrivalKey });
    } else if (arrivalKey) {
      arrivals.push({ key: arrivalKey, at: end });
    }
  }
  function hearts(effect: PreparedHeartsRecovery, start: number) {
    const at = start + 0.31 + 0.5;
    fly({ recovery: effect.recoveredCount }, discard, tavern, start + 0.31, at, start, 0.2);
    arrivals.push({ key: 'hearts', at });
    return at + 0.2;
  }
  function deal(effect: PreparedDiamondCardsDrawn, start: number) {
    const timing = stagger(
      start,
      effect.recipients.length,
      effect.recipients.length >= 7 ? duration.shortFlight : duration.flight,
    );
    effect.recipients.forEach((id, index) => {
      const point =
        measure(id === effect.localPlayerId ? anchor.localHand : anchor.player(id)) ??
        effect.fallbackDestinations[id] ??
        null;
      const at = timing.arrival(index);
      fly(
        {},
        tavern,
        centeredAt(tavern, point),
        timing.departure(index),
        at,
        timing.departure(index),
        0.08,
      );
      arrivals.push({ key: `deal:${index}`, at });
    });
    return timing.end;
  }
  function transfer(
    cards: Extract<PreparedGamePresentation, { type: 'cardsPlayed' }>['cards'],
    played: boolean,
  ) {
    const timing = stagger(0, cards.length, duration.flight);
    cards.forEach(({ card, source }, index) => {
      const target = played
        ? (measure(anchor.battleCard(card.id)) ?? measure(anchor.battleTarget))
        : discard;
      const at = timing.arrival(index);
      fly(
        { card, played, covered: played && index < cards.length - 1 },
        source,
        target,
        timing.departure(index),
        at,
        0,
        played ? 0 : 0.12,
      );
      arrivals.push({ key: `${played ? 'play' : 'damage'}:${index}`, at });
    });
  }
  switch (presentation.type) {
    case 'cardsPlayed':
      if (presentation.cards.length === 1) {
        const { card, source } = presentation.cards[0]!;
        const target = measure(anchor.battleCard(card.id)) ?? measure(anchor.battleTarget);
        place(card, source, target, 0, duration.flight, 'play:0');
      } else {
        transfer(presentation.cards, true);
      }
      break;
    case 'cardsDiscardedForDamage':
      transfer(presentation.cards, false);
      break;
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
        const landing = target && {
          ...target,
          centerX: target.centerX + ((index - (playedCards.length - 1) / 2) * target.width) / 2,
        };
        landings.set(card.id, landing);
        if (playedCards.length === 1) {
          place(card, source, landing, play.departure(index), play.arrival(index));
        } else {
          fly(
            { card, played: true, covered: index < playedCards.length - 1 },
            source,
            landing,
            play.departure(index),
            play.arrival(index),
            0,
          );
        }
      });
      let cursor = play.end;
      if (heartsRecovery) {
        cursor = hearts(heartsRecovery, cursor);
      }
      if (diamondCardsDrawn) {
        cursor = deal(diamondCardsDrawn, cursor);
      }
      const departure = cursor + duration.recognition;
      const at = departure + duration.defeat;
      arrivals.push({ key: 'departure', at: departure });
      fly(
        { card: enemy.card },
        enemy.source,
        enemy.destination === 'discard' ? discard : tavern,
        departure,
        at,
        departure,
        0.1,
      );
      arrivals.push({ key: 'enemy', at });
      const cleanup = stagger(at, battleCards.length, duration.flight);
      battleCards.forEach(({ card, source, newlyPlayed, covered }, index) => {
        const playedIndex = playedCards.findIndex((entry) => entry.card.id === card.id);
        const position = newlyPlayed ? (landings.get(card.id) ?? null) : source;
        if (position) {
          fly(
            {
              card,
              played: true,
              covered: newlyPlayed ? playedIndex < playedCards.length - 1 : covered,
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
