import type { BattleView, Suit } from '@regicide/protocol';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';

const blockedSuitEffects: Record<Suit, string> = {
  clubs: 'No double damage',
  diamonds: 'No draws',
  hearts: 'No healing',
  spades: 'No attack reduction',
};

export function EnemyArea({ battle }: { battle: BattleView | undefined }) {
  const { registerAnchor } = useGamePresentation();
  if (!battle) {
    return <p className="text-center">The Castle is clear.</p>;
  }
  const health = Math.max(0, battle.enemyHealth - battle.damageDealt);
  const { rank, suit } = battle.enemy;
  return (
    <section
      aria-label="Enemy"
      className="mx-auto flex w-[90%] max-w-[350px] items-center justify-between gap-4 pl-[4%]"
    >
      <div className="-rotate-4">
        <PlayingCard
          card={battle.enemy}
          variant="enemy"
          elementRef={(element) => registerAnchor(gamePresentationAnchor.enemy, element)}
        />
      </div>
      <div className="w-[197px] min-w-0 text-[15px] text-muted-foreground [@media(height<700px)]:leading-[18px] [@media(height<700px)]:[&_strong]:leading-[18px]">
        <h2 className="font-display text-[clamp(19px,6.2vw,24px)] leading-tight font-bold text-foreground">
          <span className="capitalize">{rank}</span> of <span className="capitalize">{suit}</span>
        </h2>
        <div className="mt-[min(8px,var(--table-gap))] flex justify-between">
          Health{' '}
          <strong className="text-base text-foreground" data-verify="enemy-health">
            {health} / {battle.enemyHealth}
          </strong>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border/60">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(100 * health) / battle.enemyHealth}%` }}
          />
        </div>
        <div className="mt-(--table-gap) flex flex-wrap gap-x-4 justify-between">
          <span>
            Attack{' '}
            <strong className="ml-1 text-base text-foreground" data-verify="enemy-attack">
              {battle.enemyAttack}
            </strong>
          </span>
          <span>
            Shield{' '}
            <strong className="ml-1 text-base text-card-selected" data-verify="enemy-shield">
              {battle.shield}
            </strong>
          </span>
        </div>
        <p className="mt-(--table-gap) flex items-center gap-2 text-sm text-foreground">
          <img
            className="w-3 brightness-0 invert-[70%] sepia-[60%] saturate-[1500%] hue-rotate-[325deg]"
            src={`${import.meta.env.BASE_URL}zonda/icons/${suit}.svg`}
            alt={suit}
          />
          {battle.immunityCancelled ? 'Immunity cancelled' : blockedSuitEffects[suit]}
        </p>
      </div>
    </section>
  );
}
