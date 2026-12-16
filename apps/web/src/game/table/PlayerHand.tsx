import { evaluatePlaySelection, selectionMode } from '../interaction/selection.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import type { TableProps } from './table.types.ts';

export function PlayerHand({
  view,
  selectedCardIds,
  onToggleCard,
  actionPending,
  actionsDisabled,
}: TableProps) {
  const { registerAnchor } = useGamePresentation();
  const mode = selectionMode(view);
  const { hand } = view.viewer;
  const count = hand.length;
  return (
    <section
      ref={(element) => registerAnchor(gamePresentationAnchor.localHand, element)}
      className="mx-auto mt-7 mb-[26px] grid w-[calc(100%-16px)] items-center justify-center [--hand-card-width:72px] [@media(max-height:800px)]:mb-5 [@media(max-height:760px)]:[--hand-card-width:62px]"
      aria-label="Your hand"
      style={{
        maxWidth: `calc(${count} * var(--hand-card-width))`,
        minHeight: 'calc(1.5 * var(--hand-card-width))',
        gridTemplateColumns:
          count > 1 ? `repeat(${count - 1}, minmax(0, 1fr)) var(--hand-card-width)` : undefined,
      }}
    >
      {!count && <p className="w-max text-sm text-muted-foreground">No cards in hand.</p>}
      {hand.map((card, index) => {
        const selected = selectedCardIds.includes(card.id);
        const candidate =
          mode === 'attack' && selectedCardIds.length && !selected
            ? evaluatePlaySelection(hand, [...selectedCardIds, card.id])
            : null;
        const position = (2 * index - count + 1) / Math.max(4, count - 1);
        return (
          <div key={card.id} className="group contents">
            {candidate?.kind === 'invalid' && (
              <p className="absolute inset-x-5 bottom-full mb-2 z-10 hidden rounded-lg bg-panel p-2 text-sm text-foreground shadow-lg group-focus-within:block">
                {candidate.reason}
              </p>
            )}
            <div
              className="w-(--hand-card-width)"
              style={{ transform: `translateY(${position ** 2 * 9}px) rotate(${position * 9}deg)` }}
            >
              <PlayingCard
                card={card}
                variant="hand"
                elementRef={(element) =>
                  registerAnchor(gamePresentationAnchor.card(card.id), element)
                }
                selected={selected}
                unavailableReason={candidate?.kind === 'invalid' ? candidate.reason : undefined}
                disabled={actionPending || actionsDisabled}
                onToggle={mode ? () => onToggleCard(card.id) : undefined}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
