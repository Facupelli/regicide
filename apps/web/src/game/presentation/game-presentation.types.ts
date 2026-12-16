import type { Card, RoyalCard } from '@regicide/protocol';
import type { CardGeometry, Center } from './card-geometry.ts';

export type GamePresentationAnchorKey =
  | `card:${string}`
  | `player:${string}`
  | 'local-hand'
  | `battle-card:${string}`
  | 'battle-target'
  | 'battle-field'
  | 'enemy'
  | 'castle'
  | 'discard'
  | 'tavern';
export const gamePresentationAnchor = {
  card: (id: string) => `card:${id}` as const,
  player: (id: string) => `player:${id}` as const,
  localHand: 'local-hand',
  battleCard: (id: string) => `battle-card:${id}` as const,
  battleTarget: 'battle-target',
  battleField: 'battle-field',
  enemy: 'enemy',
  castle: 'castle',
  discard: 'discard',
  tavern: 'tavern',
} as const;

export type Measure = (
  key: GamePresentationAnchorKey,
  within?: GamePresentationAnchorKey,
) => CardGeometry | null;
type Transfer = {
  eventId: number;
  playerId: string;
  cards: Array<{ card: Card; source: CardGeometry | null }>;
};
export type PreparedCardsPlayed = Transfer & { type: 'cardsPlayed' };
export type PreparedHeartsRecovery = {
  type: 'heartsRecovery';
  eventId: number;
  recoveredCount: number;
};
export type PreparedDiamondCardsDrawn = {
  type: 'diamondCardsDrawn';
  eventId: number;
  recipients: readonly { id: string; localCard: Card | null }[];
  localPlayerId: string;
  unmatchedLocalCardIds: readonly string[];
  fallbackDestinations: Readonly<Record<string, Center | null>>;
};
export type PreparedEnemyDefeatSequence = {
  type: 'enemyDefeatSequence';
  eventId: number;
  defeatEventId: number;
  playerId: string;
  playedCards: PreparedCardsPlayed['cards'];
  battleCards: Array<{
    card: Card;
    covered: boolean;
  }>;
  enemy: { card: RoyalCard; source: CardGeometry | null; destination: 'discard' | 'tavern' };
  heartsRecovery: PreparedHeartsRecovery | null;
  diamondCardsDrawn: PreparedDiamondCardsDrawn | null;
};
export type PreparedEnemyReveal = { type: 'enemyReveal'; card: RoyalCard; castleBefore: number };

export type PreparedGamePresentation =
  | (Transfer & { type: 'cardsDiscardedForDamage' })
  | PreparedCardsPlayed
  | PreparedHeartsRecovery
  | PreparedDiamondCardsDrawn
  | PreparedEnemyDefeatSequence;
