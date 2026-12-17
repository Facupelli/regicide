import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { previewAttack } from '@regicide/game-engine';
import type { BattleView, GameView } from '@regicide/protocol';
import { NextPlayerPrompt, YieldPrompt } from './DecisionPrompts.tsx';
import { Button } from '../../ui/Button.tsx';
import { type PlaySelectionState, selectedDamageValue } from '../interaction/selection.ts';
import { cardLabel } from '../cards/card-label.ts';
import { usePreferences } from '../preferences-context.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { turnMotionTiming } from '../presentation/motion.ts';
import { PlayerHand } from './PlayerHand.tsx';
import type { TableProps } from './table.types.ts';

type Forecast = ReturnType<typeof previewAttack>;

function Effects({
  forecast,
  battle,
  destination,
}: {
  forecast: Forecast;
  battle: BattleView;
  destination: string;
}) {
  const effects: [string, string][] = [];
  if (forecast.recovered !== null) {
    effects.push(['hearts', `Recover ${forecast.recovered}`]);
  }
  if (forecast.drawn !== null) {
    effects.push(['diamonds', `Draw ${forecast.drawn}`]);
  }
  if (!forecast.defeat && forecast.shield !== null) {
    effects.push(['spades', `Shield +${forecast.shield - battle.shield}`]);
  }
  if (forecast.doubled) {
    effects.push(['clubs', '×2 damage']);
  }
  if (forecast.blocked) {
    effects.push([battle.enemy.suit, 'Blocked']);
  }
  return (
    <ul
      className={`flex flex-wrap items-center gap-x-3 leading-5 ${effects.length + Number(!!destination) > 2 ? 'text-[13px]' : ''}`}
    >
      {destination && <li>{destination}</li>}
      {effects.map(([suit, effect]) => (
        <li key={suit} className="flex items-center gap-1.5">
          {destination && (
            <span aria-hidden="true" className="mr-1 text-muted-foreground">
              ·
            </span>
          )}
          <img
            className="w-3 brightness-0 invert-[85%]"
            src={`${import.meta.env.BASE_URL}zonda/icons/${suit}.svg`}
            alt={suit}
          />
          {effect}
        </li>
      ))}
    </ul>
  );
}

const waitingLabels = {
  turn: 'Choosing a play',
  'damage-discard': 'Defending',
  'choose-next-player': 'Choosing the next player',
};

export function DecisionArea(
  props: TableProps & {
    view: Extract<GameView, { status: 'active' }>;
    selection: PlaySelectionState;
    forecast: Forecast | null;
  },
) {
  const { view, selectedCardIds, onAction, actionPending, actionsDisabled, actionError } = props;
  const disabled = actionPending || actionsDisabled;
  const { previews } = usePreferences();
  const { turnMotion } = useGamePresentation();
  const handoffRevision = turnMotion?.handoffRevision ?? null;
  const feedback = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (handoffRevision === null) {
      return;
    }
    const fade = feedback.current?.animate([{ opacity: 0.55 }, { opacity: 1 }], {
      duration: turnMotionTiming.settle,
    });
    return () => fade?.cancel();
  }, [handoffRevision]);
  const count = selectedCardIds.length;
  const quantity = `${count} ${count === 1 ? 'card' : 'cards'}`;
  const secondary = 'border-transparent px-1 text-base';
  let title;
  let detail;
  let actions;
  let counter = `${count} selected`;

  const { interaction, battle, viewer } = view;
  const jesterAction = (interaction.kind === 'turn' || interaction.kind === 'damage-discard') &&
    interaction.canUseSoloJester && (
      <Button
        variant="secondary"
        className={secondary}
        disabled={disabled}
        onClick={() => onAction({ kind: 'use-solo-jester' })}
      >
        Use Jester
      </Button>
    );
  const acceptDefeatActions = (
    <div className={jesterAction ? 'grid grid-cols-[23%_1fr] gap-3' : 'grid'}>
      {jesterAction}
      <Button disabled={disabled} onClick={() => onAction({ kind: 'accept-defeat' })}>
        Accept defeat
      </Button>
    </div>
  );
  switch (interaction.kind) {
    case 'turn': {
      title = 'Your turn';
      counter = '';
      if (interaction.canAcceptDefeat) {
        detail = <p>Your hand is empty. Use a Solo Jester or accept defeat.</p>;
        actions = acceptDefeatActions;
        break;
      }
      const { selection, forecast } = props;
      if (selection.kind === 'invalid') {
        detail = <p className="text-danger">Invalid play: {selection.reason}</p>;
      } else if (forecast) {
        const damage = `${forecast.damage} damage`;
        title = damage;
        let destination = '';
        if (forecast.defeat) {
          const { rank } = battle.enemy;
          const name = rank.charAt(0).toUpperCase() + rank.slice(1);
          counter = damage;
          if (!view.castle.remainingCards) {
            title = 'Victory';
          } else if (forecast.defeat === 'exact') {
            title = <span className="text-card-selected">Recruit the {name}</span>;
            destination = `${name} goes on top of the Tavern.`;
          } else {
            title = 'Overkill';
            destination = `${name} goes to discard`;
          }
        }
        detail = <Effects forecast={forecast} battle={battle} destination={destination} />;
      } else if (
        selection.kind === 'valid' &&
        previews.enabled &&
        selection.play.kind === 'jester'
      ) {
        detail = <p>No incoming hit. Remove immunity and choose who plays next.</p>;
      }
      actions = (
        <div className="grid grid-cols-[23%_1fr] gap-3">
          {jesterAction}
          {interaction.canYield && !disabled && (
            <YieldPrompt key={props.viewVersion} {...props} view={view} />
          )}
          <Button
            className="col-start-2"
            disabled={disabled || selection.kind !== 'valid'}
            onClick={() => onAction({ kind: 'play-cards', cardIds: selectedCardIds })}
          >
            {count ? `Play ${quantity}` : 'Play cards'}
          </Button>
        </div>
      );
      break;
    }
    case 'damage-discard': {
      title = 'Defend';
      const { requiredDamage, canAcceptDefeat } = interaction;
      const damage = selectedDamageValue(viewer.hand, selectedCardIds);
      const covered = damage >= requiredDamage;
      const discardLabel = count ? `Discard ${quantity}` : 'Discard';
      if (canAcceptDefeat) {
        detail = (
          <p>
            Your hand cannot absorb {requiredDamage} damage.{' '}
            {interaction.canUseSoloJester && 'Use a Solo Jester or accept defeat.'}
          </p>
        );
        actions = acceptDefeatActions;
        break;
      }
      detail =
        requiredDamage === 0 ? (
          <p data-verify="zero-damage">No cards need to be discarded.</p>
        ) : (
          <div className={covered ? 'text-card-selected' : 'text-foreground'}>
            <div className="flex items-center justify-between gap-2 font-bold">
              <span>Damage covered</span>
              {jesterAction && (
                <button
                  type="button"
                  className="ml-auto px-2 text-sm underline disabled:opacity-50"
                  disabled={disabled || !count}
                  onClick={props.onClearSelection}
                >
                  Clear
                </button>
              )}{' '}
              <span className="text-lg">
                <span data-verify="selected-damage">{damage}</span> /{' '}
                <span data-verify="required-damage">{requiredDamage}</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full ${covered ? 'bg-card-selected' : 'bg-primary'}`}
                style={{ width: `${Math.min(100, (100 * damage) / requiredDamage)}%` }}
              />
            </div>
          </div>
        );
      actions = (
        <div className="grid grid-cols-[23%_1fr] gap-3">
          {jesterAction}
          {!jesterAction && requiredDamage > 0 && (
            <Button
              variant="secondary"
              className={secondary}
              disabled={disabled || !count}
              onClick={props.onClearSelection}
            >
              Clear
            </Button>
          )}
          <Button
            className="col-start-2"
            disabled={disabled || !covered}
            onClick={() =>
              onAction({
                kind: 'discard-for-damage',
                cardIds: requiredDamage ? selectedCardIds : [],
              })
            }
          >
            {requiredDamage ? discardLabel : 'Continue turn'}
          </Button>
        </div>
      );
      break;
    }
    case 'waiting': {
      const active = view.players.find((player) => player.id === view.currentPlayerId);
      title = active ? `${active.name}’s turn` : 'Waiting';
      counter = `${viewer.hand.length} ${viewer.hand.length === 1 ? 'card' : 'cards'}`;
      const last = battle.plays.at(-1);
      detail = (
        <p className="text-muted-foreground">
          {last
            ? `Last play: ${last.kind === 'attack' ? last.cards.map(cardLabel).join(' + ') : cardLabel(last.card)}`
            : 'Waiting for the first play.'}
        </p>
      );
      actions = (
        <p className="flex min-h-(--action-height) items-center justify-center gap-3 font-bold text-muted-foreground">
          <span aria-hidden="true" className="tracking-widest text-primary">
            •••
          </span>
          {waitingLabels[view.currentDecision]}
        </p>
      );
      break;
    }
    case 'choose-next-player':
      title = 'Who plays next?';
      counter = '';
      detail = <p className="text-muted-foreground">Choose a player to give them the turn.</p>;
      actions = <NextPlayerPrompt key={props.viewVersion} {...props} view={view} />;
      break;
  }
  return (
    <section
      className="relative px-[min(5vw,20px)] pb-[clamp(6px,6dvh-30px,20px)]"
      aria-label="Current decision"
      aria-busy={actionPending}
    >
      {actionError && (
        <p role="alert" className="text-danger">
          {actionError}
        </p>
      )}
      {actionPending && (
        <p role="status" className="sr-only">
          Submitting action...
        </p>
      )}
      <div
        ref={feedback}
        data-verify="decision"
        aria-live="polite"
        aria-atomic="true"
        className={`h-[88px] overflow-y-auto text-[15px] ${interaction.kind === 'turn' ? 'pt-1.5' : ''}`}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="truncate font-display text-[clamp(20px,6.2vw,23px)] leading-7 font-bold">
            {title}
          </h2>
          {counter && (
            <span
              className={`shrink-0 text-muted-foreground ${props.forecast ? 'font-bold text-base' : ''}`}
            >
              {counter}
            </span>
          )}
        </div>
        {detail}
      </div>
      <PlayerHand {...props} />
      <div
        className="decision-actions"
        data-turn-handoff={handoffRevision !== null ? '' : undefined}
        style={{ '--turn-settle-duration': `${turnMotionTiming.settle}ms` } as CSSProperties}
      >
        {actions}
      </div>
    </section>
  );
}
