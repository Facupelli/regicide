import type { GameEvent, GameView } from '@regicide/protocol';
import { centeredAt } from './card-geometry.ts';
import {
  gamePresentationAnchor as anchor,
  type Measure,
  type PreparedGamePresentation,
  type PreparedDiamondCardsDrawn,
} from './game-presentation.types.ts';

export function prepare(
  events: readonly GameEvent[],
  localPlayerId: string,
  previous: GameView,
  incoming: GameView,
  measure: Measure,
) {
  const prepared: PreparedGamePresentation[] = [];
  if (previous.status !== 'active') {
    return prepared;
  }
  const removedLocalIds = new Set<string>();
  let localDrawCount = 0;
  let lastLocalDraw: number | undefined;
  for (const event of events) {
    if (event.type === 'diamondCardsDrawn') {
      const count = event.recipientIds.filter((id) => id === localPlayerId).length;
      if (count) {
        localDrawCount += count;
        lastLocalDraw = event.id;
      }
    } else if (
      (event.type === 'cardsPlayed' || event.type === 'cardsDiscardedForDamage') &&
      event.playerId === localPlayerId
    ) {
      for (const card of event.cards) {
        removedLocalIds.add(card.id);
      }
    }
  }
  const retainedIds = new Set(
    previous.viewer.hand.filter((card) => !removedLocalIds.has(card.id)).map((card) => card.id),
  );
  const drawnCards =
    incoming.viewer.id === localPlayerId && previous.viewer.id === localPlayerId
      ? incoming.viewer.hand.filter((card) => !retainedIds.has(card.id))
      : [];
  const matchedDraws = drawnCards.length === localDrawCount;
  let localDrawIndex = 0;
  const covered = new Set(
    previous.battle.plays.flatMap((play) =>
      play.kind === 'attack' ? play.cards.slice(0, -1).map((card) => card.id) : [],
    ),
  );
  for (let index = 0; index < events.length; index++) {
    const event = events[index];
    if (event?.type !== 'cardsPlayed' && event?.type !== 'cardsDiscardedForDamage') {
      continue;
    }
    const { playerId, id: eventId } = event;
    const remote =
      playerId !== localPlayerId
        ? centeredAt(
            measure(event.type === 'cardsPlayed' ? anchor.battleTarget : anchor.discard),
            measure(anchor.player(playerId)),
          )
        : null;
    const cards = event.cards.map((card) => ({
      card,
      source: playerId === localPlayerId ? measure(anchor.card(card.id)) : remote,
    }));
    if (event.type === 'cardsDiscardedForDamage') {
      if (playerId === localPlayerId) {
        const handOrder = new Map(previous.viewer.hand.map((card, index) => [card.id, index]));
        cards.sort(
          (a, b) => (handOrder.get(a.card.id) ?? Infinity) - (handOrder.get(b.card.id) ?? Infinity),
        );
      }
      prepared.push({ type: event.type, playerId, eventId, cards });
      continue;
    }
    const heart = events[index + 1];
    const heartsRecovery =
      heart?.type === 'heartsRecovered'
        ? {
            type: 'heartsRecovery' as const,
            eventId: heart.id,
            recoveredCount: heart.recoveredCount,
          }
        : null;
    if (heartsRecovery) {
      index++;
    }
    const draw = events[index + 1];
    let diamondCardsDrawn: PreparedDiamondCardsDrawn | null = null;
    if (draw?.type === 'diamondCardsDrawn') {
      index++;
      diamondCardsDrawn = {
        type: draw.type,
        eventId: draw.id,
        recipients: draw.recipientIds.map((id) => ({
          id,
          localCard: id === localPlayerId && matchedDraws ? drawnCards[localDrawIndex++]! : null,
        })),
        localPlayerId,
        unmatchedLocalCardIds:
          !matchedDraws && draw.id === lastLocalDraw ? drawnCards.map((card) => card.id) : [],
        fallbackDestinations: Object.fromEntries(
          [...new Set(draw.recipientIds)].map((id) => [
            id,
            measure(id === localPlayerId ? anchor.localHand : anchor.player(id)),
          ]),
        ),
      };
    }
    const defeat = events[index + 1];
    if (defeat?.type !== 'enemyDefeated' || defeat.playerId !== playerId) {
      prepared.push({ type: event.type, playerId, eventId, cards });
      if (heartsRecovery) {
        prepared.push(heartsRecovery);
      }
      if (diamondCardsDrawn) {
        prepared.push(diamondCardsDrawn);
      }
      continue;
    }
    index++;
    prepared.push({
      type: 'enemyDefeatSequence',
      eventId,
      defeatEventId: defeat.id,
      playerId,
      playedCards: cards,
      battleCards: defeat.discardedCards.map((card) => ({
        card,
        newlyPlayed: cards.some((entry) => entry.card.id === card.id),
        source: measure(anchor.battleCard(card.id)),
        covered: covered.has(card.id),
      })),
      enemy: { card: defeat.enemy, source: measure(anchor.enemy), destination: defeat.destination },
      heartsRecovery,
      diamondCardsDrawn,
    });
  }
  return prepared;
}
