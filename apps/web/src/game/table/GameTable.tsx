import { TableSheet } from './TableSheet.tsx';
import { Results } from './Results.tsx';
import { BattleArea } from './BattleArea.tsx';
import { DecisionArea } from './DecisionArea.tsx';
import { EnemyArea } from './EnemyArea.tsx';
import { PlayerArea } from './PlayerArea.tsx';
import { ResourceArea, SoloJesters } from './ResourceArea.tsx';
import type { TableProps } from './table.types.ts';

export function GameTable(props: TableProps) {
  const { view } = props;
  if (view.status === 'game-over') {
    return <Results view={view} onReturnHome={props.onReturnHome} />;
  }
  const { battle } = view;
  return (
    <div
      className="mx-auto flex min-h-[min(844px,var(--screen-height))] w-full flex-col bg-[radial-gradient(ellipse_at_50%_42%,#423830,#27231f_65%,#161411)] text-foreground"
      data-verify="other-players"
    >
      <header className="flex min-h-[60px] items-center border-b border-muted bg-header pr-2 pl-4">
        <PlayerArea view={view} />
        <SoloJesters {...props} />
        <div className="ml-auto shrink-0 text-xl">
          <TableSheet
            title="Players"
            trigger={
              <>
                <span aria-hidden="true">☰</span>
                <span className="sr-only">Game menu</span>
              </>
            }
            footer="Back to game"
          >
            {view.players.map((player) => (
              <p key={player.id} className="border-b border-muted py-5 wrap-anywhere">
                {player.name}
                {player.id === view.viewer.id && ' (You)'} · {player.handSize} cards
              </p>
            ))}
          </TableSheet>
        </div>
      </header>
      <ResourceArea view={view} />
      <EnemyArea battle={battle} />
      <BattleArea battle={battle} />
      <DecisionArea {...props} view={view} />
    </div>
  );
}
