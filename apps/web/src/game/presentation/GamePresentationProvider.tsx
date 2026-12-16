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
import { recoveryMilestone } from './motion.ts';
import { prepare } from './prepare.ts';
import { prepareEntries, type PresentationEntry } from './presentation-state.ts';

type Queue = { entries: readonly PresentationEntry[]; step: number };
const empty: Queue = { entries: [], step: 0 };

export function GamePresentationProvider({ children }: { children: ReactNode }) {
  const { reduced, systemReduced } = usePreferences();
  const skipMotion = reduced.enabled || systemReduced;
  const anchors = useRef(new Map<GamePresentationAnchorKey, Anchor>());
  const session = useRef<string | null>(null);
  const [queue, setQueue] = useState(empty);
  const [handRedistributionView, setHandRedistributionView] =
    useState<GamePresentationContextValue['handRedistributionView']>(null);
  const active = queue.entries[0];
  if (skipMotion && active) {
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
    (key: GamePresentationAnchorKey) => measureAnchor(anchors.current.get(key)),
    [],
  );
  const cancelPresentations = useCallback(() => {
    setQueue(empty);
    setHandRedistributionView(null);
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
        cancelPresentations();
      }
    },
    [cancelPresentations],
  );
  const presentUpdate = useCallback<GamePresentationContextValue['presentUpdate']>(
    (gameId, revision, events, localPlayerId, commitView, views) => {
      const canAnimate =
        !skipMotion && session.current === gameId && document.visibilityState === 'visible';
      const entries =
        canAnimate && views
          ? prepareEntries(
              gameId,
              revision,
              views.previous,
              views.incoming,
              events,
              prepare(events, localPlayerId, views.previous, views.incoming, measure),
            )
          : null;
      flushSync(() => {
        setQueue(entries?.length ? { entries, step: 0 } : empty);
        setHandRedistributionView(
          canAnimate && views && !views.reconnecting ? views.incoming : null,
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
      return { ...current, step: index + 1 };
    });
  }, []);
  const onComplete = useCallback((entry: PresentationEntry) => {
    setQueue((current) =>
      current.entries[0] === entry ? { entries: current.entries.slice(1), step: 0 } : current,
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
        displayedEnemy = active.previousBattle;
      }
    }
    if (active?.presentation.type === 'enemyDefeatSequence') {
      displayedEnemy = active.milestones.slice(0, queue.step).some((m) => m.key === 'departure')
        ? 'departed'
        : active.previousBattle;
    }
    return {
      registerAnchor,
      handRedistributionView,
      displayedPiles: counts,
      damageDiscardInFlight: active?.presentation.type === 'cardsDiscardedForDamage',
      diamondDealInFlight: milestone?.key.startsWith('deal:') ?? false,
      heartsRecoveryInFlight: milestone?.key === recoveryMilestone.departure,
      displayedHandCounts: counts?.handCounts ?? null,
      hiddenBattleCards,
      hiddenHandCards,
      displayedEnemy,
      presentUpdate,
      switchSession,
      cancelPresentations,
    };
  }, [
    active,
    queue,
    registerAnchor,
    handRedistributionView,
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
            key={`${active.gameId}:${active.revision}:${active.presentation.eventId}`}
            entry={active}
            step={queue.step}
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
