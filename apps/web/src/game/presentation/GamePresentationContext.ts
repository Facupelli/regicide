import type { ActiveGameView, BattleView, GameEvent, GameView } from '@regicide/protocol';
import { createContext, useContext } from 'react';
import type { GamePresentationAnchorKey } from './game-presentation.types.ts';
import type { AttackImpact, PileCounts } from './presentation-state.ts';

export type GamePresentationContextValue = {
  registerAnchor: (
    key: GamePresentationAnchorKey,
    element: HTMLElement | null,
    rotation?: number,
  ) => void;
  turnMotion: { handoffRevision: number | null } | null;
  hiddenBattleCards: ReadonlySet<string>;
  stagedBattlefield: BattleView | null;
  hiddenHandCards: ReadonlySet<string>;
  displayedEnemy: { battle: BattleView; departed: boolean } | null;
  enemyReveal: 'back' | 'face' | null;
  displayedCastleCount: number | null;
  resultTransition: { battlefield: ActiveGameView; waitingForGameplay: boolean } | null;
  attackImpact: { phase: 'flight' | 'impact'; hit: AttackImpact } | null;
  displayedPiles: PileCounts | null;
  damageDiscardInFlight: boolean;
  diamondDealInFlight: boolean;
  heartsRecoveryInFlight: boolean;
  handRedistributionView: GameView | null;
  displayedHandCounts: Readonly<Record<string, number>> | null;
  cancelPresentations: () => void;
  presentUpdate: (
    gameId: string,
    revision: number,
    events: readonly GameEvent[],
    localPlayerId: string,
    commitView: () => void,
    views:
      | { previous: GameView; incoming: GameView; reconnecting: boolean }
      | { incoming: GameView; kind: 'new-match' }
      | null,
  ) => void;
  switchSession: (sessionKey: string | null) => void;
};

export const GamePresentationContext = createContext<GamePresentationContextValue | null>(null);

export function useGamePresentation(): GamePresentationContextValue {
  const presentation = useContext(GamePresentationContext);
  if (!presentation) {
    throw new Error('GamePresentationProvider is required');
  }
  return presentation;
}
