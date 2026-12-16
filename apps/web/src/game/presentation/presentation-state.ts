import type { ActiveGameView, BattleView, GameEvent, GameView } from '@regicide/protocol';
import type {
  PreparedDiamondCardsDrawn,
  PreparedEnemyReveal,
  PreparedGamePresentation,
  PreparedHeartsRecovery,
} from './game-presentation.types.ts';
import {
  cleanupArrival,
  dealTiming,
  enemyRevealMotion,
  playArrival,
  recoveryMilestone,
} from './motion.ts';

export type PileCounts = Readonly<{ discardCount: number; tavernCount: number }>;
export type DisplayCounts = PileCounts & {
  handCounts: Readonly<Record<string, number>> | null;
};
type Milestone = Readonly<{
  key: string;
  counts: DisplayCounts;
  revealHandCards?: readonly string[];
}>;
export type AttackImpact = Readonly<{
  arrival: string;
  enemyId: string;
  local: boolean;
  before: number;
  after: number;
  shieldGain: { previousIncoming: number } | null;
}>;

export type PresentationEntry = Readonly<{
  impact: AttackImpact | null;
  terminalAttackTable: ActiveGameView | null;
  previousBattle: BattleView;
  presentation: PreparedGamePresentation | PreparedEnemyReveal;
  gameId: string;
  revision: number;
  baseline: DisplayCounts;
  milestones: readonly Milestone[];
}>;

function validatedHandCounts(
  previous: GameView,
  incoming: GameView,
  events: readonly GameEvent[],
): Record<string, number> | null {
  const initial = new Map(previous.players.map(({ id, handSize }) => [id, handSize]));
  const counts = new Map(initial);
  const removed = new Map<string, number>();
  const drawn = new Map<string, number>();
  if (
    initial.size !== previous.players.length ||
    incoming.players.length !== previous.players.length ||
    previous.players.find((player) => player.id === previous.viewer.id)?.handSize !==
      previous.viewer.hand.length ||
    incoming.players.find((player) => player.id === incoming.viewer.id)?.handSize !==
      incoming.viewer.hand.length
  ) {
    return null;
  }
  for (const event of events) {
    if (event.type === 'enemyDefeated' || event.type === 'heartsRecovered') {
      continue;
    }
    if (event.type === 'diamondCardsDrawn') {
      for (const id of event.recipientIds) {
        const count = counts.get(id);
        if (count === undefined) {
          return null;
        }
        counts.set(id, count + 1);
        drawn.set(id, (drawn.get(id) ?? 0) + 1);
      }
    } else {
      const count = counts.get(event.playerId);
      if (count === undefined || count < event.cards.length) {
        return null;
      }
      counts.set(event.playerId, count - event.cards.length);
      removed.set(event.playerId, (removed.get(event.playerId) ?? 0) + event.cards.length);
    }
  }
  if (
    incoming.players.some(({ id, handSize }) => {
      // Subtract successful draws, not a reconstructed dealing order or hand capacity.
      const beforeDraw = handSize - (drawn.get(id) ?? 0);
      return (
        beforeDraw < 0 ||
        beforeDraw !== (initial.get(id) ?? -1) - (removed.get(id) ?? 0) ||
        counts.get(id) !== handSize
      );
    }) ||
    new Set(incoming.players.map((player) => player.id)).size !== initial.size
  ) {
    return null;
  }
  return Object.fromEntries(initial);
}

export function pileCounts(view: GameView): PileCounts {
  return { discardCount: view.discard.cards.length, tavernCount: view.tavern.remainingCards };
}

export function prepareEnemyReveal(
  gameId: string,
  revision: number,
  incoming: ActiveGameView,
  baseline: DisplayCounts = { ...pileCounts(incoming), handCounts: null },
): PresentationEntry {
  return {
    gameId,
    revision,
    presentation: {
      type: 'enemyReveal',
      card: incoming.battle.enemy,
      castleBefore: incoming.castle.remainingCards + 1,
    },
    previousBattle: incoming.battle,
    terminalAttackTable: null,
    impact: null,
    baseline,
    milestones: [enemyRevealMotion.departure, enemyRevealMotion.face].map((key) => ({
      key,
      counts: baseline,
    })),
  };
}

export function prepareEntries(
  gameId: string,
  revision: number,
  previous: GameView,
  incoming: GameView,
  events: readonly GameEvent[],
  presentations: readonly PreparedGamePresentation[],
  revealEnemy: boolean,
): PresentationEntry[] | null {
  if (previous.status !== 'active') {
    return null;
  }
  const terminalAttackTable: ActiveGameView | null =
    incoming.status === 'game-over'
      ? {
          ...incoming,
          status: 'active',
          battle: incoming.result === 'loss' ? incoming.battle : previous.battle,
          interaction: { kind: 'waiting' },
          currentPlayerId: previous.currentPlayerId,
          currentDecision: previous.currentDecision,
        }
      : null;
  const consumed = new Set<number>();
  const entries: PresentationEntry[] = [];
  const initialHands = validatedHandCounts(previous, incoming, events);
  if (!initialHands && events.some((event) => event.type === 'diamondCardsDrawn')) {
    return null;
  }
  let counts: DisplayCounts = { ...pileCounts(previous), handCounts: initialHands };
  const change = (discardDelta: number, tavernDelta: number, playerId?: string, handDelta = 0) => {
    const hands = counts.handCounts;
    counts = {
      discardCount: counts.discardCount + discardDelta,
      tavernCount: counts.tavernCount + tavernDelta,
      handCounts:
        hands && playerId !== undefined
          ? { ...hands, [playerId]: hands[playerId]! + handDelta }
          : hands,
    };
  };
  for (const presentation of presentations) {
    // The accepted play has left the player's hand before Diamonds can deal to them.
    if (presentation.type === 'cardsPlayed') {
      change(0, 0, presentation.playerId, -presentation.cards.length);
    } else if (presentation.type === 'enemyDefeatSequence') {
      change(0, 0, presentation.playerId, -presentation.playedCards.length);
    }
    const baseline = counts;
    const milestones: Milestone[] = [];
    const add = (
      key: string,
      discardDelta: number,
      tavernDelta: number,
      playerId?: string,
      handDelta = 0,
      revealHandCards?: readonly string[],
    ) => {
      change(discardDelta, tavernDelta, playerId, handDelta);
      milestones.push({ key, counts, ...(revealHandCards && { revealHandCards }) });
    };
    const addRecovery = ({ eventId, recoveredCount }: PreparedHeartsRecovery) => {
      consumed.add(eventId);
      if (recoveredCount) {
        add(recoveryMilestone.departure, -recoveredCount, 0);
        add(recoveryMilestone.arrival, 0, recoveredCount);
      }
    };
    const addDeal = (deal: PreparedDiamondCardsDrawn) => {
      consumed.add(deal.eventId);
      const lastLocal = deal.recipients.findLastIndex(({ id }) => id === deal.localPlayerId);
      for (const { kind, index, key } of dealTiming(deal.recipients.length).milestones) {
        const { id, localCard } = deal.recipients[index]!;
        if (kind === 'depart') {
          add(key, 0, -1);
        } else {
          const fallback = index === lastLocal ? deal.unmatchedLocalCardIds : undefined;
          const reveal = localCard ? [localCard.id] : fallback;
          add(key, 0, 0, id, 1, reveal);
        }
      }
    };
    let impact: AttackImpact | null = null;
    if (presentation.type === 'cardsPlayed' || presentation.type === 'enemyDefeatSequence') {
      const cards =
        presentation.type === 'cardsPlayed' ? presentation.cards : presentation.playedCards;
      const { enemy, enemyHealth, damageDealt, enemyAttack, shield } = previous.battle;
      const nextBattle =
        incoming.status === 'active' || incoming.result === 'loss' ? incoming.battle : null;
      const sameEnemy = nextBattle?.enemy.id === enemy.id ? nextBattle : null;
      const before = Math.max(0, enemyHealth - damageDealt);
      let after = before;
      if (presentation.type === 'enemyDefeatSequence' && presentation.enemy.card.id === enemy.id) {
        after = 0;
      } else if (sameEnemy) {
        after = Math.max(0, enemyHealth - sameEnemy.damageDealt);
      }
      if (before > after && cards.every(({ card }) => card.kind !== 'jester')) {
        impact = {
          arrival: playArrival(cards.length - 1),
          enemyId: enemy.id,
          local: presentation.playerId === previous.viewer.id,
          before,
          after,
          shieldGain:
            after > 0 && sameEnemy !== null && sameEnemy.shield > shield
              ? { previousIncoming: Math.max(0, enemyAttack - shield) }
              : null,
        };
      }
    }
    switch (presentation.type) {
      case 'cardsPlayed':
        consumed.add(presentation.eventId);
        presentation.cards.forEach((_, index) => add(playArrival(index), 0, 0));
        break;
      case 'heartsRecovery':
        addRecovery(presentation);
        if (!presentation.recoveredCount) {
          continue;
        }
        break;
      case 'diamondCardsDrawn':
        addDeal(presentation);
        break;
      case 'cardsDiscardedForDamage':
        consumed.add(presentation.eventId);
        presentation.cards.forEach((_, index) =>
          add(`damage:${index}`, 1, 0, presentation.playerId, -1),
        );
        break;
      case 'enemyDefeatSequence':
        consumed.add(presentation.eventId);
        consumed.add(presentation.defeatEventId);
        if (impact) {
          add(impact.arrival, 0, 0);
        }
        if (presentation.heartsRecovery) {
          addRecovery(presentation.heartsRecovery);
        }
        if (presentation.diamondCardsDrawn) {
          addDeal(presentation.diamondCardsDrawn);
        }
        add('departure', 0, 0);
        add(
          'enemy',
          presentation.enemy.destination === 'discard' ? 1 : 0,
          presentation.enemy.destination === 'tavern' ? 1 : 0,
        );
        if (presentation.battleCards.length) {
          add(cleanupArrival, presentation.battleCards.length, 0);
        }
        break;
    }
    if (counts.discardCount < 0 || counts.tavernCount < 0) {
      return null;
    }
    entries.push({
      impact,
      terminalAttackTable,
      presentation,
      gameId,
      revision,
      baseline,
      milestones,
      previousBattle: previous.battle,
    });
  }
  const authoritative = pileCounts(incoming);
  if (
    (terminalAttackTable && !entries[0]?.impact) ||
    events.some((event) => !consumed.has(event.id)) ||
    counts.discardCount !== authoritative.discardCount ||
    counts.tavernCount !== authoritative.tavernCount ||
    (counts.handCounts !== null &&
      incoming.players.some((player) => counts.handCounts?.[player.id] !== player.handSize))
  ) {
    return null;
  }
  if (
    revealEnemy &&
    incoming.status === 'active' &&
    previous.battle.enemy.id !== incoming.battle.enemy.id &&
    previous.castle.remainingCards === incoming.castle.remainingCards + 1 &&
    entries.at(-1)?.presentation.type === 'enemyDefeatSequence'
  ) {
    entries.push(prepareEnemyReveal(gameId, revision, incoming, counts));
  }
  return entries;
}
