import { useState } from 'react';
import { cardLabel } from '../cards/card-label.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import { TableSheet } from './TableSheet.tsx';
import type { TableProps } from './table.types.ts';

export function BattleHistory({
  history,
  view,
  label = 'History',
}: Pick<TableProps, 'history' | 'view'> & { label?: string }) {
  const [full, setFull] = useState(false);
  const current = history.currentUnavailable ? [] : history.battles.slice(-1);
  const battles = full ? history.battles.toReversed() : current;
  function actor(id?: string) {
    if (id === view.viewer.id) {
      return 'You';
    }
    return view.players.find((player) => player.id === id)?.name ?? 'Play';
  }
  return (
    <TableSheet
      title="Battle history"
      trigger={<span className="font-bold">{label} ›</span>}
      onClose={() => setFull(false)}
    >
      <div className="min-h-[clamp(200px,53dvh,450px)]">
        <div className="grid grid-cols-2 rounded-xl bg-[#211d1a] p-0.5">
          {['Current enemy', 'Full game'].map((tab, i) => (
            <button
              key={tab}
              className="min-h-10 rounded-lg text-muted-foreground aria-pressed:bg-[#57483c] aria-pressed:font-bold aria-pressed:text-foreground"
              aria-pressed={full === (i === 1)}
              onClick={() => setFull(i === 1)}
            >
              {tab}
            </button>
          ))}
        </div>
        {history.partial && (
          <p className="mt-3 text-sm">Partial history · Some events are unavailable.</p>
        )}
        {!battles.length && <p className="py-5">No battle details available.</p>}
        {battles.map(({ enemy, entries, opening }) => (
          <section key={enemy.id}>
            <div className="mt-5 flex justify-between gap-2 text-sm text-muted-foreground">
              <strong className="text-primary uppercase">{cardLabel(enemy)}</strong>Latest first
            </div>
            {entries.toReversed().map((entry, i) => (
              <div
                key={entries.length - i}
                className="flex items-start gap-4 border-b border-muted py-5"
              >
                {entry.cards.length > 0 && (
                  <div className="flex shrink-0 [--covered:16px] [--overlap:-16px] [--play-width:42px]">
                    {entry.cards.map((card) => (
                      <PlayingCard key={card.id} card={card} variant="played" />
                    ))}
                  </div>
                )}
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <strong className="mb-1 flex flex-wrap justify-between gap-1 text-lg">
                    <span>{actor(entry.actor)}</span>
                    <span>{entry.health}</span>
                  </strong>
                  <div className="text-muted-foreground">
                    {entry.details.map((detail) => (
                      <p key={detail}>{detail}</p>
                    ))}
                    {entry.discarded && (
                      <details>
                        <summary className="cursor-pointer">
                          Discarded {entry.discarded.length}{' '}
                          {entry.discarded.length === 1 ? 'card' : 'cards'} for damage.
                        </summary>
                        {entry.discarded.map(cardLabel).join(', ')}
                      </details>
                    )}
                    {!entry.actor && <p>{entry.cards.map(cardLabel).join(' + ')}</p>}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-4 py-5 [--pile-card-width:42px]">
              <PlayingCard card={enemy} variant="pile" />
              <div>
                <strong>
                  <span className="capitalize">{enemy.rank}</span> of{' '}
                  <span className="capitalize">{enemy.suit}</span>
                  {opening && ' revealed'}
                </strong>
                <p className="text-muted-foreground">{opening}</p>
              </div>
            </div>
          </section>
        ))}
      </div>
    </TableSheet>
  );
}
