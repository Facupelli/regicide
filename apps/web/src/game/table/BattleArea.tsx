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
  const { registerAnchor } = useGamePresentation();
  const field = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const groups =
    battle?.plays.map((play) => (play.kind === 'attack' ? play.cards : [play.card])) ?? [];
  const largeWidth = groups.reduce(
    (total, cards) => total + 60 + 34 * (cards.length - 1) + 14,
    -14,
  );
  const compact = largeWidth > width;
  useLayoutEffect(() => {
    const node = field.current!;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setWidth(entry.contentRect.width);
        node.scrollTop = node.scrollHeight;
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const node = field.current!;
    node.scrollTop = node.scrollHeight;
  }, [groups.length, width]);
  return (
    <section
      className="relative mx-auto mt-2 w-[92%] max-w-[360px]"
      aria-label="Battle area"
      data-verify="current-play"
    >
      <div
        aria-hidden="true"
        className="invisible absolute top-1/2 left-1/2 aspect-2/3 w-[60px] -translate-x-1/2 -translate-y-1/2"
        ref={(element) => registerAnchor(gamePresentationAnchor.battleTarget, element)}
      />
      <div className="flex h-10 items-center justify-between px-1 text-[15px] font-bold">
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
        ref={field}
        className={`flex h-[clamp(106px,100dvh-654px,166px)] flex-wrap content-center-safe justify-evenly gap-x-[14px] gap-y-[10px] overflow-y-auto overscroll-contain px-1 py-1.5 ${compact ? '[--covered:23px] [--play-width:48px]' : '[--covered:26px] [--play-width:60px]'} [--overlap:calc(-1*var(--covered))]`}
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
                elementRef={(element) =>
                  registerAnchor(gamePresentationAnchor.battleCard(card.id), element)
                }
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
