import { useEffect, useLayoutEffect, useRef, type Ref } from 'react';
import { preload } from 'react-dom';
import type { ActiveGameView } from '@regicide/protocol';
import { previewAttack } from '@regicide/game-engine';
import { evaluatePlaySelection } from '../interaction/selection.ts';
import { usePreferences } from '../preferences-context.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { resultLandscape, useResultReveal } from '../presentation/useResultReveal.ts';
import { TurnNotice } from './sheet-context.ts';
import { Inspection } from '../cards/Inspection.tsx';
import { GameSettings } from './GameSettings.tsx';
import { Results } from './Results.tsx';
import { BattleArea } from './BattleArea.tsx';
import { DecisionArea } from './DecisionArea.tsx';
import { EnemyArea } from './EnemyArea.tsx';
import { PlayerArea } from './PlayerArea.tsx';
import { ResourceArea, SoloJesters } from './ResourceArea.tsx';
import type { TableProps } from './table.types.ts';

import './table.css';

export function GameTable(props: TableProps) {
  const { resultTransition, cancelPresentations } = useGamePresentation();
  const result = props.view.status === 'game-over' ? props.view : null;
  const transition = result ? resultTransition : null;
  const battlefield = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const revealing = transition !== null && !transition.waitingForGameplay;
  useResultReveal(
    revealing ? (result?.result ?? null) : null,
    battlefield,
    section,
    cancelPresentations,
  );
  useEffect(() => {
    if (!result) {
      preload(resultLandscape('win'), { as: 'image' });
      preload(resultLandscape('loss'), { as: 'image' });
    }
  }, [result]);
  useLayoutEffect(() => {
    if (result) {
      for (const dialog of battlefield.current?.querySelectorAll<HTMLDialogElement>(
        'dialog[open]',
      ) ?? []) {
        dialog.close();
      }
    }
  }, [result]);
  const view = transition?.battlefield ?? props.view;
  return (
    <div
      className={`relative flex min-h-0 flex-1 flex-col justify-center-safe ${transition ? 'overflow-clip bg-[#241f1b]' : ''}`}
      onClick={revealing ? cancelPresentations : undefined}
    >
      {view.status === 'active' && (
        <Battlefield {...props} view={view} tableRef={battlefield} inactive={transition !== null} />
      )}
      {result && (
        <Results
          view={result}
          history={props.history}
          onStartSolo={props.onStartSolo}
          onReturnHome={props.onReturnHome}
          sectionRef={section}
          transitioning={transition !== null}
        />
      )}
    </div>
  );
}

function Battlefield({
  tableRef,
  inactive,
  ...props
}: TableProps & { view: ActiveGameView; tableRef: Ref<HTMLDivElement>; inactive: boolean }) {
  const { view } = props;
  const { previews } = usePreferences();
  const { battle } = view;
  const selection = evaluatePlaySelection(
    view.viewer.hand,
    view.interaction.kind === 'turn' ? props.selectedCardIds : [],
  );
  const forecast =
    previews.enabled && selection.kind === 'valid' && selection.play.kind === 'attack'
      ? previewAttack(battle, selection.play, {
          handSizes: view.players.map((player) => player.handSize),
          tavern: view.tavern.remainingCards,
          discard: view.discard.cards.length,
        })
      : null;
  const current = view.players.find((player) => player.id === view.currentPlayerId);
  const notice = view.currentPlayerId === view.viewer.id ? 'Your turn' : `Turn: ${current?.name}`;
  return (
    <TurnNotice value={notice}>
      <Inspection>
        <span className="sr-only" role="status">
          {notice}
        </span>
        <div
          ref={tableRef}
          inert={inactive}
          className="game-table mx-auto grid w-full flex-1 bg-[radial-gradient(ellipse_at_50%_42%,#423830,#27231f_65%,#161411)] text-foreground"
          data-verify="other-players"
        >
          <header className="flex min-h-[clamp(46px,7dvh,60px)] items-center border-b border-muted bg-header pr-2 pl-4">
            <PlayerArea view={view} />
            <SoloJesters view={view} />
            <div className="ml-auto shrink-0 text-xl">
              <GameSettings
                view={view}
                actionsDisabled={props.actionsDisabled}
                onAction={props.onAction}
                onEndCoop={props.onEndCoop}
              />
            </div>
          </header>
          <ResourceArea view={view} />
          <EnemyArea battle={battle} forecast={forecast} />
          <BattleArea battle={battle} history={props.history} view={view} />
          <DecisionArea {...props} view={view} selection={selection} forecast={forecast} />
        </div>
      </Inspection>
    </TurnNotice>
  );
}
