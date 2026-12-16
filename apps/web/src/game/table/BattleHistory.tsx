import type { BattleView } from '@regicide/protocol';
import { cardLabel } from '../cards/card-label.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import { TableSheet } from './TableSheet.tsx';

export function BattleHistory({
  battle,
  label = 'History',
}: {
  battle: BattleView;
  label?: string;
}) {
  return (
    <TableSheet title="Battle history" trigger={<span className="font-bold">{label} ›</span>}>
      <div className="min-h-[clamp(200px,53dvh,450px)]">
        <h3 className="rounded-xl bg-panel py-2.5 text-center font-bold">Current enemy</h3>
        <div className="mt-5 flex justify-between gap-2 text-sm text-muted-foreground">
          <strong className="text-primary uppercase">{cardLabel(battle.enemy)}</strong>Latest first
        </div>
        {!battle.plays.length && <p className="py-5">No plays yet</p>}
        {battle.plays.toReversed().map((play, index) => {
          const cards = play.kind === 'attack' ? play.cards : [play.card];
          return (
            <div key={index} className="flex items-center gap-4 border-b border-muted py-5">
              <div className="flex shrink-0 [--covered:16px] [--overlap:-16px] [--play-width:42px]">
                {cards.map((card) => (
                  <PlayingCard key={card.id} card={card} variant="played" />
                ))}
              </div>
              <div>
                <strong>Play {battle.plays.length - index}</strong>
                <p className="text-muted-foreground">{cards.map(cardLabel).join(' + ')}</p>
              </div>
            </div>
          );
        })}
        <div className="flex items-center gap-4 py-5 [--pile-card-width:42px]">
          <PlayingCard card={battle.enemy} variant="pile" />
          <div>
            <strong>
              <span className="capitalize">{battle.enemy.rank}</span> of{' '}
              <span className="capitalize">{battle.enemy.suit}</span> revealed
            </strong>
            <p className="text-muted-foreground">
              {battle.enemyHealth} health · {battle.enemyAttack} attack
            </p>
          </div>
        </div>
      </div>
    </TableSheet>
  );
}
