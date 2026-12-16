import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { usePreferences } from '../preferences-context.ts';
import { AnimationOverlay } from './AnimationOverlay.tsx';
import {
  GamePresentationContext,
  type GamePresentationContextValue,
} from './GamePresentationContext.ts';
import { measureAnchor, type Anchor } from './card-geometry.ts';
import type { GamePresentationAnchorKey } from './game-presentation.types.ts';
import { enemyRevealMotion, recoveryMilestone } from './motion.ts';
import { prepare } from './prepare.ts';
import {
  completedBattlefield,
  prepareEnemyReveal,
  prepareEntries,
  type AttackImpact,
  type PresentationEntry,
} from './presentation-state.ts';

type Queue = {
  entries: readonly PresentationEntry[];
  step: number;
  impact: AttackImpact | null;
};
const empty: Queue = { entries: [], step: 0, impact: null };

export function GamePresentationProvider({ children }: { children: ReactNode }) {
  const { reduced, systemReduced } = usePreferences();
  const skipMotion = reduced.enabled || systemReduced;
  const anchors = useRef(new Map<GamePresentationAnchorKey, Anchor>());
  const session = useRef<string | null>(null);
  const [queue, setQueue] = useState(empty);
  const [turnMotion, setTurnMotion] = useState<GamePresentationContextValue['turnMotion']>(null);
  const [handRedistributionView, setHandRedistributionView] =
    useState<GamePresentationContextValue['handRedistributionView']>(null);
  const [resultBattlefield, setResultBattlefield] = useState<
    NonNullable<GamePresentationContextValue['resultTransition']>['battlefield'] | null
  >(null);
  const active = queue.entries[0];
  if (skipMotion && resultBattlefield) {
    setResultBattlefield(null);
  }
  if (skipMotion && (active || queue.impact)) {
    setQueue(empty);
  }
  const registerAnchor = useCallback(
    (key: GamePresentationAnchorKey, element: HTMLElement | null, rotation = 0) => {
      if (element) {
        anchors.current.set(key, { element, rotation });
      } else {
        anchors.current.delete(key);
      }
    },
    [],
  );
  const measure = useCallback(
    (key: GamePresentationAnchorKey, within?: GamePresentationAnchorKey) =>
      measureAnchor(anchors.current.get(key), within && anchors.current.get(within)?.element),
    [],
  );
  const cancelPresentations = useCallback(() => {
    setQueue(empty);
    setHandRedistributionView(null);
    setResultBattlefield(null);
  }, []);
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) {
        cancelPresentations();
      }
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('resize', cancelPresentations);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('resize', cancelPresentations);
    };
  }, [cancelPresentations]);
  const switchSession = useCallback(
    (key: string | null) => {
      if (session.current !== key) {
        session.current = key;
        setTurnMotion(null);
        cancelPresentations();
      }
    },
    [cancelPresentations],
  );
  const presentUpdate = useCallback<GamePresentationContextValue['presentUpdate']>(
    (gameId, revision, events, localPlayerId, commitView, views) => {
      const canAnimate =
        !skipMotion && session.current === gameId && document.visibilityState === 'visible';
      const resultBattlefield =
        canAnimate &&
        views &&
        'previous' in views &&
        !views.reconnecting &&
        views.previous.status === 'active' &&
        views.incoming.status === 'game-over'
          ? completedBattlefield(views.previous, views.incoming)
          : null;
      let entries: PresentationEntry[] | null = null;
      if (canAnimate && views && (views.incoming.status === 'active' || resultBattlefield)) {
        if ('previous' in views) {
          entries = prepareEntries(
            gameId,
            revision,
            views.previous,
            views.incoming,
            events,
            prepare(events, localPlayerId, views.previous, views.incoming, measure),
            !views.reconnecting,
          );
        } else if (views.incoming.status === 'active') {
          entries = [prepareEnemyReveal(gameId, revision, views.incoming)];
        }
      }
      flushSync(() => {
        setTurnMotion(
          canAnimate &&
            views &&
            'previous' in views &&
            !views.reconnecting &&
            views.previous.status === 'active' &&
            views.incoming.status === 'active'
            ? {
                handoffRevision:
                  views.previous.currentPlayerId !== views.incoming.currentPlayerId
                    ? revision
                    : null,
              }
            : null,
        );
        setQueue(entries?.length ? { entries, step: 0, impact: null } : empty);
        setResultBattlefield(resultBattlefield);
        setHandRedistributionView(
          canAnimate && views && 'previous' in views && !views.reconnecting ? views.incoming : null,
        );
        commitView();
      });
    },
    [measure, skipMotion],
  );
  const onArrival = useCallback((entry: PresentationEntry, key: string) => {
    setQueue((current) => {
      if (current.entries[0] !== entry) {
        return current;
      }
      const index = entry.milestones.findIndex((m) => m.key === key);
      if (index < current.step) {
        return current;
      }
      return {
        ...current,
        step: index + 1,
        impact:
          entry.impact &&
          index >= entry.milestones.findIndex((m) => m.key === entry.impact?.arrival)
            ? entry.impact
            : current.impact,
      };
    });
  }, []);
  const onComplete = useCallback((entry: PresentationEntry) => {
    setQueue((current) =>
      current.entries[0] === entry
        ? { ...current, entries: current.entries.slice(1), step: 0 }
        : current,
    );
  }, []);
  const onCancel = useCallback((entry: PresentationEntry) => {
    setQueue((current) => (current.entries[0] === entry ? empty : current));
  }, []);
  const value = useMemo<GamePresentationContextValue>(() => {
    const milestone = active?.milestones[queue.step - 1];
    const counts = milestone?.counts ?? active?.baseline ?? null;
    const hiddenBattleCards = new Set<string>();
    const hiddenHandCards = new Set<string>();
    queue.entries.forEach((entry, index) => {
      for (const { revealHandCards } of entry.milestones.slice(index === 0 ? queue.step : 0)) {
        for (const id of revealHandCards ?? []) {
          hiddenHandCards.add(id);
        }
      }
    });
    let displayedEnemy: GamePresentationContextValue['displayedEnemy'] = null;
    if (active?.presentation.type === 'cardsPlayed') {
      for (const { card } of active.presentation.cards.slice(queue.step)) {
        hiddenBattleCards.add(card.id);
      }
      if (hiddenBattleCards.size) {
        displayedEnemy = { battle: active.previousBattle, departed: false };
      }
    }
    if (active?.presentation.type === 'enemyDefeatSequence') {
      const reached = active.milestones.slice(0, queue.step);
      displayedEnemy = {
        battle: active.previousBattle,
        departed: reached.some((m) => m.key === 'departure'),
      };
      if (reached.some((m) => m.key === 'enemy')) {
        for (const { card } of active.presentation.battleCards) {
          hiddenBattleCards.add(card.id);
        }
      }
    }
    const reveal = queue.entries.find(({ presentation }) => presentation.type === 'enemyReveal');
    const revealActive = reveal !== undefined && active === reveal;
    let enemyReveal: GamePresentationContextValue['enemyReveal'] = null;
    if (revealActive) {
      enemyReveal = milestone?.key === enemyRevealMotion.face ? 'face' : 'back';
    }
    const displayedCastleCount =
      reveal?.presentation.type === 'enemyReveal' && (!revealActive || queue.step === 0)
        ? reveal.presentation.castleBefore
        : null;
    let attackImpact: GamePresentationContextValue['attackImpact'] = null;
    if (queue.impact) {
      attackImpact = { phase: 'impact', hit: queue.impact };
    } else if (active?.impact) {
      attackImpact = { phase: 'flight', hit: active.impact };
    }
    return {
      registerAnchor,
      turnMotion: skipMotion ? null : turnMotion,
      handRedistributionView,
      displayedPiles: counts,
      damageDiscardInFlight: active?.presentation.type === 'cardsDiscardedForDamage',
      diamondDealInFlight: milestone?.key.startsWith('deal:') ?? false,
      heartsRecoveryInFlight: milestone?.key === recoveryMilestone.departure,
      displayedHandCounts: counts?.handCounts ?? null,
      hiddenBattleCards,
      stagedBattlefield:
        active?.presentation.type === 'enemyDefeatSequence' ? active.previousBattle : null,
      hiddenHandCards,
      displayedEnemy,
      enemyReveal,
      displayedCastleCount,
      resultTransition: resultBattlefield
        ? { battlefield: resultBattlefield, waitingForGameplay: active !== undefined }
        : null,
      attackImpact,
      presentUpdate,
      switchSession,
      cancelPresentations,
    };
  }, [
    active,
    queue,
    registerAnchor,
    skipMotion,
    turnMotion,
    handRedistributionView,
    resultBattlefield,
    presentUpdate,
    switchSession,
    cancelPresentations,
  ]);
  return (
    <GamePresentationContext value={value}>
      {children}
      {active &&
        createPortal(
          <AnimationOverlay
            key={`${active.gameId}:${active.revision}:${active.presentation.type === 'enemyReveal' ? 'reveal' : active.presentation.eventId}`}
            entry={active}
            step={queue.step}
            holdForImpact={active.terminal && queue.entries.length === 1}
            measure={measure}
            onArrival={onArrival}
            onComplete={onComplete}
            onCancel={onCancel}
          />,
          document.body,
        )}
    </GamePresentationContext>
  );
}
