import type { Context } from 'hono';
import { apiError } from '../../http/api-error.ts';
import { endGame as endGameOperation } from './end-game.ts';

export function endGame(c: Context<{ Variables: { playerId: string } }, '/:gameId'>) {
  const result = endGameOperation(c.req.param('gameId'), c.get('playerId'));
  if (!result.ok) {
    switch (result.reason) {
      case 'game-not-found':
        return c.json(apiError('game-not-found', 'Game not found'), 404);
      case 'not-host':
        return c.json(apiError('not-host', 'Only the host can end the game'), 403);
    }
  }
  return c.body(null, 204);
}
