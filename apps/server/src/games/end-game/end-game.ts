import { gameHub } from '../game-hub.ts';
import { gameStore } from '../game-store.ts';

type EndGameResult = { ok: true } | { ok: false; reason: 'game-not-found' | 'not-host' };

export function endGame(gameId: string, playerId: string): EndGameResult {
  const session = gameStore.get(gameId);
  if (!session) {
    return { ok: false, reason: 'game-not-found' };
  }
  if (session.hostPlayerId !== playerId) {
    return { ok: false, reason: 'not-host' };
  }

  gameStore.delete(gameId);
  gameHub.closeEndedGame(gameId);
  return { ok: true };
}
