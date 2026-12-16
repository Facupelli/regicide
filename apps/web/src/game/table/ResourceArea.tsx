import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import type { TableProps } from './table.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';

export function SoloJesters({ view, actionPending, actionsDisabled, onAction }: TableProps) {
  if (view.soloJestersRemaining === null) {
    return null;
  }
  const usable =
    view.status === 'active' &&
    (view.interaction.kind === 'turn' || view.interaction.kind === 'damage-discard') &&
    view.interaction.canUseSoloJester;
  return (
    <button
      type="button"
      className="flex min-h-11 items-center gap-3 text-sm font-bold disabled:opacity-60 [--pile-card-width:26px]"
      disabled={!usable || actionPending || actionsDisabled}
      onClick={() => onAction({ kind: 'use-solo-jester' })}
      aria-label={`Use Solo Jester (${view.soloJestersRemaining} remaining)`}
    >
      <PlayingCard variant="pile" card={{ kind: 'jester', id: 'solo-resource' }} />
      Solo Jesters · {view.soloJestersRemaining}
    </button>
  );
}

export function ResourceArea({ view }: Pick<TableProps, 'view'>) {
  const {
    registerAnchor,
    displayedPiles,
    displayedCastleCount,
    enemyReveal,
    damageDiscardInFlight,
    diamondDealInFlight,
    heartsRecoveryInFlight,
  } = useGamePresentation();
  const piles = [
    ['Castle', displayedCastleCount ?? view.castle.remainingCards, gamePresentationAnchor.castle],
    [
      'Tavern',
      displayedPiles?.tavernCount ?? view.tavern.remainingCards,
      gamePresentationAnchor.tavern,
    ],
    [
      'Discard',
      displayedPiles?.discardCount ?? view.discard.cards.length,
      gamePresentationAnchor.discard,
    ],
  ] as const;
  return (
    <section aria-label="Game resources" className="flex justify-between px-[11%] py-(--table-gap)">
      {piles.map(([label, count, anchor]) => {
        const isDiscard = anchor === gamePresentationAnchor.discard;
        const isTavern = anchor === gamePresentationAnchor.tavern;
        const isCastle = anchor === gamePresentationAnchor.castle;
        const empty = (isDiscard || isCastle) && count === 0;
        const raiseCounter =
          (isCastle && enemyReveal !== null) ||
          (isDiscard && (damageDiscardInFlight || heartsRecoveryInFlight)) ||
          (isTavern && (diamondDealInFlight || heartsRecoveryInFlight));
        return (
          <div
            key={label}
            role="img"
            aria-label={`${label}: ${count} cards`}
            className="flex w-12 flex-col items-center gap-2 text-[13px] text-muted-foreground"
          >
            <div
              className={`relative ${empty ? 'rounded-[7%/5%] outline outline-dashed outline-card-border' : ''}`}
            >
              {count > 1 && (
                <span aria-hidden="true" className="absolute top-1 left-1">
                  <PlayingCard variant="pile" />
                </span>
              )}
              <PlayingCard
                variant="pile"
                invisible={empty}
                elementRef={(element) => registerAnchor(anchor, element)}
              />
              <strong
                className={`absolute -right-3 -bottom-2 grid size-[26px] place-items-center rounded-full border border-card-border bg-panel text-sm text-foreground ${raiseCounter ? 'z-101' : ''}`}
              >
                {count}
              </strong>
            </div>
            {label}
          </div>
        );
      })}
    </section>
  );
}
