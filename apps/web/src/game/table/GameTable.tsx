import { evaluatePlaySelection, selectedDamageValue } from '../interaction/selection.ts';
import { BattleArea } from './BattleArea.tsx';
import { DecisionArea } from './DecisionArea.tsx';
import { EnemyArea } from './EnemyArea.tsx';
import { PlayerArea } from './PlayerArea.tsx';
import { PlayerHand } from './PlayerHand.tsx';
import { ResourceArea, SoloJesters } from './ResourceArea.tsx';
import type { TableProps } from './table.types.ts';

export function GameTable(props: TableProps) {
  const { view, selectedCardIds } = props;
  const battle = view.status === 'active' || view.result === 'loss' ? view.battle : undefined;
  const hasOpponents = view.players.some((player) => player.id !== view.viewer.id);
  return (
    <div
      className="mx-auto flex min-h-[min(844px,var(--screen-height))] w-full flex-col bg-[radial-gradient(ellipse_at_50%_42%,#423830,#27231f_65%,#161411)] text-foreground"
      data-verify="other-players"
    >
      <header className="flex min-h-[60px] items-center border-b border-muted bg-header pr-2 pl-4">
        <PlayerArea view={view} />
        <SoloJesters {...props} />
        <button
          type="button"
          className="ml-auto size-11 shrink-0 text-xl"
          popoverTarget="table-menu"
          aria-label="Game menu"
        >
          ☰
        </button>
        <div
          popover="auto"
          id="table-menu"
          className="m-auto max-w-[90vw] rounded-xl bg-panel p-5 text-foreground backdrop:bg-black/50"
        >
          <h2 className="font-display text-xl">Players</h2>
          {view.players.map((player) => (
            <p key={player.id} className="wrap-anywhere">
              {player.name}
              {player.id === view.viewer.id && ' (You)'} · {player.handSize} cards
            </p>
          ))}
          <button
            type="button"
            className="mt-3 min-h-11 font-bold text-primary"
            popoverTarget="table-menu"
          >
            Back to game
          </button>
        </div>
      </header>
      <ResourceArea view={view} />
      <EnemyArea battle={battle} />
      <BattleArea battle={battle} />
      <div className="mt-auto grid grid-cols-3 gap-y-3 p-3">
        <DecisionArea
          {...props}
          hasOpponents={hasOpponents}
          playSelection={evaluatePlaySelection(view.viewer.hand, selectedCardIds)}
          selectedDamage={selectedDamageValue(view.viewer.hand, selectedCardIds)}
        />
        <PlayerHand {...props} hasOpponents={hasOpponents} />
      </div>
    </div>
  );
}
