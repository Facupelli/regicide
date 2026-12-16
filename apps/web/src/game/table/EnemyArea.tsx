import type { previewAttack } from '@regicide/game-engine';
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

function Change({ current }: { current: number }) {
  return (
    <span className="text-muted-foreground">
      {current} <span aria-hidden="true">→</span>
      <span className="sr-only">projected to</span>{' '}
    </span>
  );
}

export function EnemyArea({
  battle: currentBattle,
  forecast: currentForecast,
}: {
  battle: BattleView;
  forecast: ReturnType<typeof previewAttack> | null;
}) {
  const { registerAnchor, displayedEnemy } = useGamePresentation();
  const battle = displayedEnemy && displayedEnemy !== 'departed' ? displayedEnemy : currentBattle;
  const forecast = displayedEnemy ? null : currentForecast;
  const health = Math.max(0, battle.enemyHealth - battle.damageDealt);
  const remaining = forecast?.remaining ?? health;
  const hit = Math.max(0, battle.enemyAttack - battle.shield);
  const incoming = forecast?.incoming ?? hit;
  const shield = forecast?.shield ?? battle.shield;
  const { rank, suit } = battle.enemy;
  return (
    <section
      aria-label="Enemy"
      style={{ visibility: displayedEnemy === 'departed' ? 'hidden' : undefined }}
      className="mx-auto flex w-[90%] max-w-[350px] items-center justify-between gap-3 pl-[4%]"
    >
      <div className="-rotate-4">
        <PlayingCard
          card={battle.enemy}
          variant="enemy"
          elementRef={(element) => registerAnchor(gamePresentationAnchor.enemy, element, -4)}
        />
      </div>
      <div className="w-[204px] min-w-0 text-[15px] leading-5 text-muted-foreground [@media(height<700px)]:leading-[17px]">
        <h2 className="font-display text-[clamp(19px,6vw,23px)] leading-tight font-bold text-foreground">
          <span className="capitalize">{rank}</span> of <span className="capitalize">{suit}</span>
        </h2>
        <div className="mt-(--table-gap) flex justify-between">
          Health{' '}
          <strong
            className="text-base leading-[inherit] text-foreground"
            data-verify="enemy-health"
          >
            {forecast ? (
              <>
                <Change current={health} />
                <span className={remaining === 0 ? 'text-card-selected' : ''}>{remaining}</span>
              </>
            ) : (
              `${health} / ${battle.enemyHealth}`
            )}
          </strong>
        </div>
        <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-border/60">
          <div
            className="bg-primary"
            style={{ width: `${(100 * remaining) / battle.enemyHealth}%` }}
          />
          {forecast && (
            <div
              className="bg-[#ffc692]/75"
              style={{
                width: `${(100 * (health - remaining)) / battle.enemyHealth}%`,
                borderLeft: remaining ? '1px solid #302820' : undefined,
              }}
            />
          )}
        </div>
        <div className="mt-(--table-gap) flex justify-between text-base leading-[inherit] font-bold text-foreground">
          Counterattack{' '}
          <strong className={`text-[18px] ${incoming ? 'text-primary' : 'text-card-selected'}`}>
            {hit !== incoming && !forecast?.defeat && <Change current={hit} />}
            {incoming}
          </strong>
        </div>
        <p className="mt-0.5 text-[13px] [@media(height>=700px)]:mt-1">
          {forecast?.defeat ? (
            'Defeated before it strikes'
          ) : (
            <>
              Attack <span data-verify="enemy-attack">{battle.enemyAttack}</span> − Shield{' '}
              <span data-verify="enemy-shield">
                {battle.shield}
                {shield !== battle.shield && ` → ${shield}`}
              </span>
            </>
          )}
        </p>
        <p className="mt-0.5 [@media(height>=700px)]:mt-1 flex items-center gap-2 text-[14px] text-foreground">
          <img
            className="w-3 brightness-0 invert-[80%] sepia-[30%]"
            src={`${import.meta.env.BASE_URL}zonda/icons/${suit}.svg`}
            alt={suit}
          />
          {battle.immunityCancelled ? 'Immunity cancelled' : blockedSuitEffects[suit]}
        </p>
      </div>
    </section>
  );
}
