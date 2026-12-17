import { useCallback, useEffect, useEffectEvent, useReducer, useRef, useState } from 'react';
import type {
  AgentModelId,
  AgentPausedMessage,
  AgentResumedMessage,
  AgentStatus,
  GameUpdatedMessage,
  GameView,
  LobbyUpdatedMessage,
  LobbyView,
  PlayerCommand,
  UpdateGameAgentSettingsRequest,
} from '@regicide/protocol';
import { ApiClientError } from '../api-client.ts';
import { connectGameSocket } from './game-socket.ts';
import {
  addAgent,
  agentStatus,
  createGame,
  endGame,
  getGame,
  isGameNotFound,
  joinGame,
  removeAgent,
  retryAgent,
  startGame,
  updateAgentSettings,
  submitAction,
} from './games-api.ts';
import { useGamePresentation } from '../game/presentation/GamePresentationContext.ts';
import { viewVersion, visibleSync, type VisibleSync } from './live-sync.ts';
import type { PublicHistory } from './public-history.ts';
import { clearSavedSession, readSavedSession, saveSession } from './saved-session.ts';
import {
  sessionReducer,
  type LobbyStart,
  type PlayingOperation,
  type SessionState,
} from './session-state.ts';

export type SessionScreen =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'restoring' }
  | { status: 'restore-error'; message: string }
  | { status: 'error'; message: string }
  | {
      status: 'lobby';
      gameId: string;
      playerId: string;
      view: LobbyView;
      start: LobbyStart;
      profileBacked: boolean;
    }
  | {
      status: 'playing';
      gameId: string;
      view: GameView;
      history: PublicHistory;
      viewVersion: string;
      sync: VisibleSync;
      operation: PlayingOperation;
      actionError: string | null;
      isHost: boolean;
      agentPause: AgentPausedMessage | null;
    };

export function useGameSession() {
  const [state, dispatch] = useReducer(sessionReducer, undefined, () => {
    const identity = readSavedSession();
    return identity ? { status: 'restoring' as const, identity } : { status: 'idle' as const };
  });
  const entryInFlight = useRef(false);
  const playingInFlight = useRef(false);
  const latestAgentStatusRequestId = useRef(0);
  const presentation = useGamePresentation();
  const [agentInfo, setAgentInfo] = useState<{ gameId: string; status: AgentStatus } | null>(null);
  const [agentStatusError, setAgentStatusError] = useState<{
    gameId: string;
    message: string;
  } | null>(null);

  const restoring = state.status === 'restoring';
  const restoreIdentity = restoring ? state.identity : null;
  useEffect(() => {
    if (!restoreIdentity) {
      return;
    }
    let active = true;
    const identity = restoreIdentity;
    void getGame(identity.gameId, identity.playerToken)
      .then((response) => {
        if (!active) {
          return;
        }
        dispatch({
          type: 'restored',
          identity: { ...identity, playerId: response.playerId },
          view: response.view,
          isHost: response.isHost,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        if (
          (error instanceof ApiClientError &&
            error.status === 401 &&
            error.code === 'invalid-credential') ||
          isGameNotFound(error)
        ) {
          clearSavedSession(identity);
          dispatch({
            type: 'restore-invalid',
            identity,
            message:
              'Your previous game is no longer available. You can start or join another game.',
          });
          return;
        }
        dispatch({
          type: 'restore-failed',
          identity,
          message: errorMessage(error, 'Could not restore your game'),
        });
      });
    return () => {
      active = false;
    };
  }, [restoreIdentity]);

  const gameId = state.status === 'lobby' || state.status === 'playing' ? state.gameId : undefined;
  const playerToken =
    state.status === 'lobby' || state.status === 'playing' ? state.playerToken : undefined;

  const isHost =
    state.status === 'lobby'
      ? state.view.hostPlayerId === state.playerId
      : state.status === 'playing' && state.isHost;
  const hasAgents =
    (state.status === 'lobby' || state.status === 'playing') &&
    state.view.players.some((player) => player.controller === 'agent');
  const requestAgentStatus = useCallback((gameId: string, playerToken: string) => {
    const requestId = ++latestAgentStatusRequestId.current;
    const completion = agentStatus(gameId, playerToken).then(
      (response) => {
        if (requestId !== latestAgentStatusRequestId.current) {
          return;
        }
        setAgentInfo({ gameId, status: response.status });
        setAgentStatusError(null);
      },
      (error: unknown) => {
        if (requestId !== latestAgentStatusRequestId.current) {
          return;
        }
        setAgentStatusError({
          gameId,
          message: errorMessage(error, 'Could not load AI teammate information'),
        });
      },
    );
    return {
      completion,
      invalidate: () => {
        if (requestId === latestAgentStatusRequestId.current) {
          latestAgentStatusRequestId.current += 1;
        }
      },
    };
  }, []);

  const inLobby = state.status === 'lobby';
  useEffect(() => {
    if (!inLobby || !gameId || !playerToken || !isHost) {
      return;
    }
    return requestAgentStatus(gameId, playerToken).invalidate;
  }, [inLobby, gameId, playerToken, isHost, requestAgentStatus]);

  const onLobbyUpdated = useEffectEvent(
    (gameId: string, playerToken: string, message: LobbyUpdatedMessage) => {
      dispatch({ type: 'lobby-updated', gameId, playerToken, view: message.view });
    },
  );

  const onGameUpdated = useEffectEvent(
    (gameId: string, playerToken: string, message: GameUpdatedMessage, observedLobby: boolean) => {
      const current = state;
      if (
        (current.status !== 'lobby' && current.status !== 'playing') ||
        current.gameId !== gameId ||
        current.playerToken !== playerToken
      ) {
        return;
      }
      if (current.status === 'lobby') {
        presentation.switchSession(gameId);
        presentation.presentUpdate(
          gameId,
          message.revision,
          [],
          current.playerId,
          () => {
            dispatch({
              type: 'lobby-game-started',
              gameId,
              playerToken,
              view: message.view,
              revision: message.revision,
            });
          },
          observedLobby && message.revision === 0
            ? { kind: 'new-match', incoming: message.view }
            : null,
        );
        return;
      }
      if (message.revision <= current.live.revision) {
        dispatch({ type: 'snapshot-observed', gameId, playerToken, revision: message.revision });
        return;
      }

      presentation.presentUpdate(
        gameId,
        message.revision,
        message.events,
        current.playerId,
        () => {
          dispatch({
            type: 'snapshot-received',
            gameId,
            playerToken,
            revision: message.revision,
            view: message.view,
            events: message.events,
          });
        },

        current.live.revision >= 0 && message.revision === current.live.revision + 1
          ? {
              previous: current.view,
              incoming: message.view,
              reconnecting: visibleSync(current.live) === 'connecting',
            }
          : null,
      );
    },
  );

  const onAgentPaused = useEffectEvent(
    (gameId: string, playerToken: string, message: AgentPausedMessage) => {
      dispatch({ type: 'agent-paused', gameId, playerToken, message });
      const current = state;
      if (
        current.status === 'playing' &&
        current.gameId === gameId &&
        current.playerToken === playerToken &&
        current.isHost &&
        current.live.revision === message.revision &&
        current.view.status === 'active' &&
        current.view.currentPlayerId === message.playerId
      ) {
        requestAgentStatus(gameId, playerToken);
      }
    },
  );

  const onAgentResumed = useEffectEvent(
    (gameId: string, playerToken: string, message: AgentResumedMessage) => {
      dispatch({
        type: 'agent-resumed',
        gameId,
        playerToken,
        revision: message.revision,
        playerId: message.playerId,
      });
      const current = state;
      if (
        current.status === 'playing' &&
        current.gameId === gameId &&
        current.playerToken === playerToken &&
        current.isHost &&
        current.live.revision === message.revision &&
        current.view.status === 'active' &&
        current.view.currentPlayerId === message.playerId
      ) {
        requestAgentStatus(gameId, playerToken);
      }
    },
  );

  const onDisconnected = useEffectEvent((gameId: string, playerToken: string) => {
    if (
      (state.status !== 'playing' && state.status !== 'lobby') ||
      state.gameId !== gameId ||
      state.playerToken !== playerToken
    ) {
      return;
    }
    if (state.status === 'playing') {
      latestAgentStatusRequestId.current += 1;
    }
    presentation.cancelPresentations();
    dispatch({ type: 'disconnected', gameId, playerToken });
  });

  function forgetEndedGame(gameId: string, playerToken: string) {
    clearSavedSession({ gameId, playerToken });
    dispatch({ type: 'game-ended', gameId, playerToken });
  }

  const onGameEnded = useEffectEvent((gameId: string, playerToken: string) => {
    if (state.status !== 'lobby' && state.status !== 'playing') {
      return;
    }
    if (state.gameId === gameId && state.playerToken === playerToken) {
      presentation.switchSession(null);
      forgetEndedGame(gameId, playerToken);
    }
  });

  useEffect(() => {
    if (!gameId || !playerToken) {
      return;
    }
    let observedLobby = false;
    return connectGameSocket({
      gameId,
      playerToken,
      onLobbyUpdated: (message) => {
        observedLobby = true;
        onLobbyUpdated(gameId, playerToken, message);
      },
      onGameUpdated: (message) => onGameUpdated(gameId, playerToken, message, observedLobby),
      onAgentPaused: (message) => onAgentPaused(gameId, playerToken, message),
      onAgentResumed: (message) => onAgentResumed(gameId, playerToken, message),
      onGameEnded: () => onGameEnded(gameId, playerToken),
      onDisconnected: () => {
        observedLobby = false;
        onDisconnected(gameId, playerToken);
      },
    });
  }, [gameId, playerToken]);

  async function createCoop(name: string, profileToken?: string) {
    if (entryInFlight.current || playingInFlight.current) {
      return;
    }
    entryInFlight.current = true;
    dispatch({ type: 'session-load-started' });
    try {
      const response = await createGame(name, profileToken);
      saveSession(response);
      dispatch({
        type: 'lobby-entered',
        identity: response,
        view: response.view,
        profileBacked: Boolean(profileToken),
      });
    } catch (error) {
      dispatch({
        type: 'session-load-failed',
        message: errorMessage(error, 'Could not create a game'),
      });
    } finally {
      entryInFlight.current = false;
    }
  }

  async function joinCoop(
    id: string,
    name: string,
  ): Promise<{ ok: true } | { ok: false; message: string }> {
    if ((state.status === 'lobby' || state.status === 'playing') && state.gameId === id) {
      return { ok: true };
    }
    if (entryInFlight.current || playingInFlight.current) {
      return { ok: false, message: 'Another game request is in progress.' };
    }
    entryInFlight.current = true;
    const replacingSession = state.status === 'lobby' || state.status === 'playing';
    if (!replacingSession) {
      dispatch({ type: 'session-load-started' });
    }
    try {
      const response = await joinGame(id, name);
      saveSession(response);
      dispatch({
        type: 'lobby-entered',
        identity: response,
        view: response.view,
        profileBacked: false,
      });
      return { ok: true };
    } catch (error) {
      const message = errorMessage(error, 'Could not join the game');
      if (!replacingSession) {
        dispatch({ type: 'session-load-failed', message });
      }
      return { ok: false, message };
    } finally {
      entryInFlight.current = false;
    }
  }

  async function startSolo(name: string) {
    if (entryInFlight.current || playingInFlight.current) {
      return;
    }
    entryInFlight.current = true;
    presentation.switchSession(null);
    dispatch({ type: 'session-load-started' });
    try {
      const lobby = await createGame(name);
      saveSession(lobby);
      const response = await startGame(lobby.gameId, lobby.playerToken);
      presentation.switchSession(lobby.gameId);
      presentation.presentUpdate(
        lobby.gameId,
        0,
        [],
        lobby.playerId,
        () => dispatch({ type: 'solo-game-started', identity: lobby, view: response.view }),
        { kind: 'new-match', incoming: response.view },
      );
    } catch (error) {
      dispatch({
        type: 'session-load-failed',
        message: errorMessage(error, 'Could not start a game'),
      });
    } finally {
      entryInFlight.current = false;
    }
  }

  async function endCoop() {
    const current = state;
    if (current.status !== 'playing' || !current.isHost) {
      return;
    }
    try {
      await endGame(current.gameId, current.playerToken);
    } catch (error) {
      if (!isGameNotFound(error)) {
        throw error;
      }
    }
    forgetEndedGame(current.gameId, current.playerToken);
  }

  function returnHome() {
    if (state.status !== 'playing' || state.view.status !== 'game-over') {
      return;
    }
    clearSavedSession(state);
    presentation.switchSession(null);
    dispatch({ type: 'return-home' });
  }

  function clearEntryError() {
    if (state.status === 'error') {
      dispatch({ type: 'return-home' });
    }
  }

  async function addAiTeammate(model: AgentModelId) {
    const current = state;
    if (current.status !== 'lobby' || current.view.hostPlayerId !== current.playerId) {
      return;
    }
    if (!current.profileBacked) {
      return;
    }
    const response = await addAgent(current.gameId, current.playerToken, model);
    dispatch({
      type: 'lobby-updated',
      gameId: current.gameId,
      playerToken: current.playerToken,
      view: response.view,
    });
  }

  async function removeAiTeammate(agentId: string) {
    const current = state;
    if (current.status !== 'lobby' || current.view.hostPlayerId !== current.playerId) {
      return;
    }
    const response = await removeAgent(current.gameId, current.playerToken, agentId);
    dispatch({
      type: 'lobby-updated',
      gameId: current.gameId,
      playerToken: current.playerToken,
      view: response.view,
    });
  }

  async function saveAiSettings(settings: UpdateGameAgentSettingsRequest) {
    const current = state;
    if ((current.status !== 'lobby' && current.status !== 'playing') || !isHost) {
      return;
    }
    latestAgentStatusRequestId.current += 1;
    await updateAgentSettings(current.gameId, current.playerToken, settings);
    await requestAgentStatus(current.gameId, current.playerToken).completion;
  }

  async function retryAi() {
    const current = state;
    if (current.status !== 'playing' || !current.isHost) {
      return;
    }
    const requestId = ++latestAgentStatusRequestId.current;
    const response = await retryAgent(current.gameId, current.playerToken);
    if (requestId !== latestAgentStatusRequestId.current) {
      return;
    }
    setAgentInfo({ gameId: current.gameId, status: response.status });
    setAgentStatusError(null);
  }

  async function startCoop() {
    const current = state;
    if (
      current.status !== 'lobby' ||
      current.view.hostPlayerId !== current.playerId ||
      (current.start.status !== 'ready' && current.start.status !== 'error') ||
      entryInFlight.current
    ) {
      return;
    }

    entryInFlight.current = true;
    dispatch({ type: 'start-requested', gameId: current.gameId, playerToken: current.playerToken });
    try {
      // The socket may arrive before the HTTP response.
      await startGame(current.gameId, current.playerToken);
      dispatch({
        type: 'start-accepted',
        gameId: current.gameId,
        playerToken: current.playerToken,
      });
    } catch (error) {
      // A game update may already have confirmed the start despite a lost HTTP response.
      dispatch({
        type: 'start-failed',
        gameId: current.gameId,
        playerToken: current.playerToken,
        message: errorMessage(error, 'Could not start the game'),
      });
    } finally {
      entryInFlight.current = false;
    }
  }

  async function submit(command: PlayerCommand): Promise<'accepted' | 'not-accepted'> {
    const current = state;
    if (
      current.status !== 'playing' ||
      current.view.status !== 'active' ||
      current.live.sync !== 'ready' ||
      playingInFlight.current
    ) {
      return 'not-accepted';
    }

    playingInFlight.current = true;
    dispatch({
      type: 'operation-started',
      gameId: current.gameId,
      playerToken: current.playerToken,
      operation: 'submitting',
    });
    try {
      await submitAction(current.gameId, current.playerToken, command);
      // HTTP confirms acceptance; only a newer socket view completes the update.
      dispatch({
        type: 'operation-accepted',
        gameId: current.gameId,
        playerToken: current.playerToken,
        submittedAtRevision: current.live.revision,
      });
      return 'accepted';
    } catch (error) {
      dispatch({
        type: 'operation-failed',
        gameId: current.gameId,
        playerToken: current.playerToken,
        submittedAtRevision: current.live.revision,
        message: errorMessage(error, 'Could not submit action'),
      });
      return 'not-accepted';
    } finally {
      playingInFlight.current = false;
      dispatch({
        type: 'operation-finished',
        gameId: current.gameId,
        playerToken: current.playerToken,
      });
    }
  }

  return {
    screen: toScreen(state),
    createCoop,
    joinCoop,
    startSolo,
    endCoop,
    returnHome,
    clearEntryError,
    retryRestore: () => dispatch({ type: 'restore-requested' }),
    abandonRestore: () => {
      if (state.status === 'restore-error') {
        clearSavedSession(state.identity);
        dispatch({ type: 'return-home' });
      }
    },
    startCoop,
    addAiTeammate,
    removeAiTeammate,
    saveAiSettings,
    retryAi,
    refreshAiStatus: () => {
      if (gameId && playerToken && isHost && (hasAgents || inLobby)) {
        requestAgentStatus(gameId, playerToken);
      }
    },
    agentStatus:
      isHost && (hasAgents || inLobby) && agentInfo && agentInfo.gameId === gameId
        ? agentInfo.status
        : null,
    agentStatusError:
      isHost && (hasAgents || inLobby) && agentStatusError && agentStatusError.gameId === gameId
        ? agentStatusError.message
        : null,
    submit,
  };
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    return `${error.message} (${error.code}, HTTP ${error.status})`;
  }
  return error instanceof Error ? error.message : fallback;
}

function toScreen(state: SessionState): SessionScreen {
  if (state.status === 'lobby') {
    return {
      status: 'lobby',
      gameId: state.gameId,
      playerId: state.playerId,
      view: state.view,
      start: state.start,
      profileBacked: state.profileBacked,
    };
  }
  if (state.status === 'playing') {
    return {
      status: 'playing',
      gameId: state.gameId,
      view: state.view,
      history: state.history,
      viewVersion: viewVersion(state.gameId, state.live),
      sync: visibleSync(state.live),
      operation: state.operation,
      actionError: state.actionError,
      isHost: state.isHost,
      agentPause: state.agentPause,
    };
  }
  if (state.status === 'restoring') {
    return { status: 'restoring' };
  }
  if (state.status === 'restore-error') {
    return { status: 'restore-error', message: state.message };
  }
  return state;
}
