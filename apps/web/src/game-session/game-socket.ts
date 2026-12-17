import {
  AgentPausedMessageSchema,
  AgentResumedMessageSchema,
  GAME_ENDED_CLOSE_CODE,
  GameUpdatedMessageSchema,
  LobbyUpdatedMessageSchema,
  type AgentPausedMessage,
  type AgentResumedMessage,
  type GameUpdatedMessage,
  type LobbyUpdatedMessage,
} from '@regicide/protocol';
import * as v from 'valibot';
import { getGame, isGameNotFound } from './games-api.ts';

type GameSocketOptions = {
  gameId: string;
  playerToken: string;
  onLobbyUpdated: (message: LobbyUpdatedMessage) => void;
  onGameUpdated: (message: GameUpdatedMessage) => void;
  onAgentPaused: (message: AgentPausedMessage) => void;
  onAgentResumed: (message: AgentResumedMessage) => void;
  onDisconnected: () => void;
  onGameEnded: () => void;
};

export function connectGameSocket({
  gameId,
  playerToken,
  onLobbyUpdated,
  onGameUpdated,
  onAgentPaused,
  onAgentResumed,
  onDisconnected,
  onGameEnded,
}: GameSocketOptions): () => void {
  const url = new URL(`/games/${encodeURIComponent(gameId)}/ws`, window.location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('playerToken', playerToken);

  let stopped = false;
  let socket: WebSocket;
  let retry: ReturnType<typeof setTimeout> | undefined;

  function connect() {
    if (stopped) {
      return;
    }
    const connection = new WebSocket(url);
    socket = connection;
    let opened = false;
    connection.onopen = () => {
      opened = true;
    };
    connection.onmessage = (event) => {
      if (stopped) {
        return;
      }
      let data: unknown;
      try {
        data = JSON.parse(event.data);
      } catch {
        connection.close();
        return;
      }
      const lobby = v.safeParse(LobbyUpdatedMessageSchema, data);
      if (lobby.success) {
        onLobbyUpdated(lobby.output);
        return;
      }
      const game = v.safeParse(GameUpdatedMessageSchema, data);
      if (game.success) {
        onGameUpdated(game.output);
        return;
      }
      const paused = v.safeParse(AgentPausedMessageSchema, data);
      if (paused.success) {
        onAgentPaused(paused.output);
        return;
      }
      const resumed = v.safeParse(AgentResumedMessageSchema, data);
      if (resumed.success) {
        onAgentResumed(resumed.output);
        return;
      }
      connection.close();
    };
    connection.onclose = (event) => {
      if (stopped) {
        return;
      }
      if (event.code === GAME_ENDED_CLOSE_CODE) {
        onGameEnded();
        return;
      }
      onDisconnected();
      if (opened) {
        retry = setTimeout(connect, 1500);
      } else {
        void retryAfterFailedUpgrade();
      }
    };
  }

  async function retryAfterFailedUpgrade() {
    try {
      await getGame(gameId, playerToken);
    } catch (error) {
      if (isGameNotFound(error)) {
        if (!stopped) {
          onGameEnded();
        }
        return;
      }
    }
    if (!stopped) {
      retry = setTimeout(connect, 1500);
    }
  }

  connect();
  return () => {
    stopped = true;
    clearTimeout(retry);
    socket.close();
  };
}
