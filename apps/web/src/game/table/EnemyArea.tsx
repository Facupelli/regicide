import type { previewAttack } from '@regicide/game-engine';
import type { BattleView, Suit } from '@regicide/protocol';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import { attackImpactMotion, easing } from '../presentation/motion.ts';

const pickup = `cubic-bezier(${easing.pickup.join(', ')})`;
const settle = `cubic-bezier(${easing.settle.join(', ')})`;
const restingRotation = -4;

function healthWidth(health: number, maximum: number) {
  return `${maximum ? (100 * health) / maximum : 0}%`;
}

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
  const { registerAnchor, displayedEnemy, attackImpact } = useGamePresentation();
  const battle = displayedEnemy?.battle ?? currentBattle;
  const attack = attackImpact?.hit.enemyId === battle.enemy.id ? attackImpact : null;
  const hitImpact = attack?.phase === 'impact' ? attack.hit : null;
  const [preview, setPreview] = useState({
    live: currentForecast?.remaining,
    attack: attack?.hit,
    held: undefined as number | undefined,
  });
  const live = currentForecast?.remaining;
  if (preview.attack !== attack?.hit || preview.live !== live) {
    const acceptedPreview = attack?.hit.local ? preview.live : undefined;
    setPreview({
      live,
      attack: attack?.hit,
      held: preview.attack === attack?.hit ? preview.held : acceptedPreview,
    });
  }
  const forecast = displayedEnemy ? null : currentForecast;
  const health = hitImpact?.after ?? Math.max(0, battle.enemyHealth - battle.damageDealt);
  const remaining =
    forecast?.remaining ?? (attack?.phase === 'flight' ? preview.held : undefined) ?? health;
  const previewStart = Math.max(
    hitImpact?.after ?? 0,
    preview.held ?? hitImpact?.before ?? remaining,
  );
  const fadeDamage = hitImpact && preview.held !== undefined && preview.held < hitImpact.before;
  const panel = useRef<HTMLDivElement>(null);
  const solid = useRef<HTMLDivElement>(null);
  const damage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement | null>(null);
  const setAnchor = useCallback(
    (element: HTMLElement | null) =>
      registerAnchor(gamePresentationAnchor.enemy, element, restingRotation),
    [registerAnchor],
  );
  const fading = fadeDamage && !forecast;
  const damageStart = fading ? previewStart : remaining;
  const damageWidth = Math.max(0, (fading ? hitImpact.before : health) - damageStart);
  const maximum = battle.enemyHealth;
  useLayoutEffect(() => {
    if (!hitImpact) {
      return;
    }
    const reaction = card.current?.animate(
      [
        { translate: '0 0', transform: 'rotate(0deg)', easing: pickup },
        {
          translate: '0 -4px',
          transform: 'rotate(-1.5deg)',
          offset: attackImpactMotion.pickup / attackImpactMotion.reaction,
          easing: settle,
        },
        { translate: '0 0', transform: 'rotate(0deg)' },
      ],
      attackImpactMotion.reaction * 1000,
    );
    const timing = { duration: attackImpactMotion.health * 1000, easing: settle };
    const transition =
      previewStart === hitImpact.after
        ? null
        : solid.current?.animate(
            { width: [healthWidth(previewStart, maximum), healthWidth(hitImpact.after, maximum)] },
            timing,
          );
    const fade = fadeDamage ? damage.current?.animate({ opacity: [1, 0] }, timing) : null;
    const keepPanelVisible =
      hitImpact.after === 0
        ? panel.current?.animate({ visibility: ['visible', 'visible'] }, timing)
        : null;
    return () => {
      keepPanelVisible?.cancel();
      reaction?.cancel();
      transition?.cancel();
      fade?.cancel();
    };
  }, [hitImpact, maximum, previewStart, fadeDamage]);
  const hit = Math.max(0, battle.enemyAttack - battle.shield);
  const incoming = forecast?.incoming ?? hit;
  const shield = forecast?.shield ?? battle.shield;
  const { rank, suit } = battle.enemy;
  return (
    <section
      aria-label="Enemy"
      style={{ visibility: displayedEnemy?.departed ? 'hidden' : undefined }}
      className="mx-auto flex w-[90%] max-w-[350px] items-center justify-between gap-3 pl-[4%]"
    >
      <div ref={setAnchor} className="[&>*]:-rotate-4">
        <PlayingCard
          card={battle.enemy}
          variant="enemy"
          elementRef={(element) => {
            card.current = element;
          }}
        />
      </div>
      <div
        ref={panel}
        className="w-[204px] min-w-0 text-[15px] leading-5 text-muted-foreground [@media(height<700px)]:leading-[17px]"
      >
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
        <div className="relative mt-1 h-1.5 overflow-hidden rounded-full bg-border/60">
          <div
            ref={damage}
            className="absolute inset-y-0 bg-[#ffc692]/75"
            style={{
              left: healthWidth(damageStart, maximum),
              width: healthWidth(damageWidth, maximum),
              opacity: fading ? 0 : undefined,
              borderLeft: damageStart > 0 && damageWidth > 0 ? '1px solid #302820' : undefined,
            }}
          />
          <div
            ref={solid}
            className="relative h-full bg-primary"
            style={{ width: healthWidth(remaining, maximum) }}
          />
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
