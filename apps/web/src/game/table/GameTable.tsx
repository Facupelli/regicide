import { previewAttack } from '@regicide/game-engine';
import { evaluatePlaySelection } from '../interaction/selection.ts';
import { usePreferences } from '../preferences-context.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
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
  const { terminalAttackTable } = useGamePresentation();
  const view = terminalAttackTable ?? props.view;
  const { previews } = usePreferences();
  if (view.status === 'game-over') {
    return (
      <Results
        view={view}
        history={props.history}
        onStartSolo={props.onStartSolo}
        onReturnHome={props.onReturnHome}
      />
    );
  }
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
          className="game-table mx-auto grid w-full flex-1 bg-[radial-gradient(ellipse_at_50%_42%,#423830,#27231f_65%,#161411)] text-foreground"
          data-verify="other-players"
        >
          <header className="flex min-h-[clamp(46px,7dvh,60px)] items-center border-b border-muted bg-header pr-2 pl-4">
            <PlayerArea view={view} />
            <SoloJesters {...props} />
            <div className="ml-auto shrink-0 text-xl">
              <GameSettings view={view} />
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
