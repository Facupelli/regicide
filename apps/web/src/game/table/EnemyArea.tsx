import type { previewAttack } from '@regicide/game-engine';
import type { BattleView, Suit } from '@regicide/protocol';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import {
  attackImpactMotion,
  easing,
  enemyDepartureMotion,
  enemyRevealMotion,
  shieldEmphasisMotion,
} from '../presentation/motion.ts';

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
  const { registerAnchor, displayedEnemy, enemyReveal, attackImpact } = useGamePresentation();
  const battle = displayedEnemy?.battle ?? currentBattle;
  const attack = attackImpact?.hit.enemyId === battle.enemy.id ? attackImpact : null;
  const hitImpact = attack?.phase === 'impact' ? attack.hit : null;
  const [preview, setPreview] = useState({
    live: currentForecast,
    attack: attack?.hit,
    held: null as typeof currentForecast,
  });
  const live = currentForecast;
  if (preview.attack !== attack?.hit || preview.live !== live) {
    const acceptedPreview = attack?.hit.local ? preview.live : null;
    setPreview({
      live,
      attack: attack?.hit,
      held: preview.attack === attack?.hit ? preview.held : acceptedPreview,
    });
  }
  const forecast = displayedEnemy || enemyReveal ? null : currentForecast;
  const health = hitImpact?.after ?? Math.max(0, battle.enemyHealth - battle.damageDealt);
  const heldHealth = preview.held?.remaining;
  const remaining =
    forecast?.remaining ?? (attack?.phase === 'flight' ? heldHealth : undefined) ?? health;
  const previewStart = Math.max(
    hitImpact?.after ?? 0,
    heldHealth ?? hitImpact?.before ?? remaining,
  );
  const fadeDamage = hitImpact && heldHealth !== undefined && heldHealth < hitImpact.before;
  const solid = useRef<HTMLDivElement>(null);
  const damage = useRef<HTMLDivElement>(null);
  const shieldValue = useRef<HTMLSpanElement>(null);
  const counterattackValue = useRef<HTMLElement>(null);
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
    return () => {
      reaction?.cancel();
      transition?.cancel();
      fade?.cancel();
    };
  }, [hitImpact, maximum, previewStart, fadeDamage]);
  const hit = Math.max(0, battle.enemyAttack - battle.shield);
  const statsForecast = attack?.phase === 'flight' ? preview.held : forecast;
  const incoming = statsForecast?.incoming ?? hit;
  const shield = statsForecast?.shield ?? battle.shield;
  const previousIncoming = preview.held?.incoming ?? hitImpact?.shieldGain?.previousIncoming;
  const becomesProtected = previousIncoming !== undefined && previousIncoming > 0 && hit === 0;
  useLayoutEffect(() => {
    if (!hitImpact?.shieldGain) {
      return;
    }
    const { emphasis, recovery } = shieldEmphasisMotion;
    const total = emphasis + recovery;
    const mint = 'var(--color-card-selected)';
    const resting = 'var(--color-muted-foreground)';
    const shieldPulse = shieldValue.current?.animate(
      [
        { color: resting, easing: settle },
        { color: mint, offset: emphasis / total, easing: settle },
        { color: resting },
      ],
      total * 1000,
    );
    const counterattackTransition = becomesProtected
      ? counterattackValue.current?.animate(
          { color: ['var(--color-primary)', mint] },
          {
            duration: total * 1000,
            easing: settle,
          },
        )
      : null;
    return () => {
      shieldPulse?.cancel();
      counterattackTransition?.cancel();
    };
  }, [hitImpact, becomesProtected]);
  const { rank, suit } = battle.enemy;
  const departed = displayedEnemy?.departed ?? false;
  const informationHidden = departed || enemyReveal === 'back';
  let informationFade: number = 0;
  if (departed) {
    informationFade = enemyDepartureMotion.informationFade;
  } else if (enemyReveal === 'face') {
    informationFade = enemyRevealMotion.informationFade;
  }
  return (
    <section
      aria-label="Enemy"
      className="mx-auto flex w-[90%] max-w-[350px] items-center justify-between gap-3 pl-[4%]"
    >
      <div ref={setAnchor} className="[&>*]:-rotate-4">
        <PlayingCard
          card={battle.enemy}
          variant="enemy"
          invisible={departed || enemyReveal !== null}
          elementRef={(element) => {
            card.current = element;
          }}
        />
      </div>
      <div
        key={battle.enemy.id}
        aria-hidden={informationHidden || undefined}
        className={`w-[204px] min-w-0 text-[15px] leading-5 text-muted-foreground transition-opacity ease-linear motion-reduce:transition-none [@media(height<700px)]:leading-[17px] ${informationHidden ? 'opacity-0' : ''}`}
        style={{ transitionDuration: `${informationFade}s` }}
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
          <strong
            ref={counterattackValue}
            className={`text-[18px] ${incoming ? 'text-primary' : 'text-card-selected'}`}
          >
            {hit !== incoming && !statsForecast?.defeat && <Change current={hit} />}
            {incoming}
          </strong>
        </div>
        <p className="mt-0.5 text-[13px] [@media(height>=700px)]:mt-1">
          {statsForecast?.defeat ? (
            'Defeated before it strikes'
          ) : (
            <>
              Attack <span data-verify="enemy-attack">{battle.enemyAttack}</span> − Shield{' '}
              <span ref={shieldValue} data-verify="enemy-shield">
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
