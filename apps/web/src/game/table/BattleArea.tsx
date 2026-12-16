import { useLayoutEffect, useRef, useState } from 'react';
import type { BattleView } from '@regicide/protocol';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import { BattleHistory } from './BattleHistory.tsx';

import type { TableProps } from './table.types.ts';

export function BattleArea({
  battle,
  history,
  view,
}: { battle: BattleView | undefined } & Pick<TableProps, 'history' | 'view'>) {
  const { registerAnchor, hiddenBattleCards, stagedBattlefield } = useGamePresentation();
  const field = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const groups =
    (stagedBattlefield ?? battle)?.plays.map((play) =>
      play.kind === 'attack' ? play.cards : [play.card],
    ) ?? [];
  const gap = 10;
  // Half a card remains exposed inside each play. Extra rows scroll rather
  // than squeezing the indices below a readable size.
  const units = groups.reduce((total, cards) => total + 1 + (cards.length - 1) / 2, 0);
  const single = Math.min(
    60,
    size.height / 1.5,
    (size.width - gap * (groups.length - 1)) / Math.max(1, units),
  );
  const cardWidth = Math.floor(
    single >= 44 ? single : Math.max(34, Math.min(48, (size.height - gap) / 3)),
  );
  useLayoutEffect(() => {
    const node = field.current!;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        const { width, height } = entry.contentRect;
        setSize({ width, height });
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const node = field.current!;
    node.scrollTop = node.scrollHeight;
  }, [groups.length, size]);
  return (
    <section
      className="relative mx-auto flex min-h-0 w-[92%] max-w-[360px] flex-col"
      aria-label="Battle area"
      data-verify="current-play"
    >
      <div
        aria-hidden="true"
        className="invisible absolute top-1/2 left-1/2 aspect-2/3 -translate-x-1/2 -translate-y-1/2"
        style={{ width: cardWidth }}
        ref={(element) => registerAnchor(gamePresentationAnchor.battleTarget, element)}
      />
      <div className="flex h-[clamp(34px,6dvh,44px)] shrink-0 items-center justify-between px-1 text-[15px] font-bold">
        <h2>
          {groups.length} {groups.length === 1 ? 'play' : 'plays'}
        </h2>
        {battle && (
          <div className="text-muted-foreground">
            <BattleHistory history={history} view={view} />
          </div>
        )}
      </div>
      <div
        ref={(element) => {
          field.current = element;
          registerAnchor(gamePresentationAnchor.battleField, element);
        }}
        className="flex min-h-0 flex-1 flex-wrap content-center-safe justify-evenly overflow-auto overscroll-contain px-1 py-[3px] [--covered:calc(var(--play-width)/2)] [--overlap:calc(-1*var(--covered))]"
        style={{ gap, '--play-width': `${cardWidth}px` } as React.CSSProperties}
        aria-label="Accepted plays"
      >
        {groups.map((cards, index) => (
          <div
            key={index}
            className="flex shrink-0 odd:-rotate-2 even:rotate-2"
            aria-label={`Play ${index + 1}`}
          >
            {cards.map((card) => (
              <PlayingCard
                key={card.id}
                card={card}
                variant="played"
                invisible={hiddenBattleCards.has(card.id)}
                elementRef={(element) =>
                  registerAnchor(
                    gamePresentationAnchor.battleCard(card.id),
                    element,
                    index % 2 ? 2 : -2,
                  )
                }
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
