import { previewAttack, type PlayValidation } from '@regicide/game-engine';
import type { ActiveGameView, GameView } from '@regicide/protocol';
import { NextPlayerPrompt, YieldPrompt } from './DecisionPrompts.tsx';
import { Button } from '../../ui/Button.tsx';
import { evaluatePlaySelection, selectedDamageValue } from '../interaction/selection.ts';
import { cardLabel } from '../cards/card-label.ts';
import { usePreferences } from '../preferences-context.ts';
import { PlayerHand } from './PlayerHand.tsx';
import type { TableProps } from './table.types.ts';

function Forecast({
  view,
  play,
}: {
  view: ActiveGameView;
  play: Extract<PlayValidation, { kind: 'valid' }>['play'];
}) {
  if (play.kind === 'jester') {
    return <p>No incoming hit. Remove immunity and choose who plays next.</p>;
  }
  const { battle, players, tavern, discard } = view;
  const forecast = previewAttack(battle, play, {
    handSizes: players.map((player) => player.handSize),
    tavern: tavern.remainingCards,
    discard: discard.cards.length,
  });
  const effects: [string, string][] = [];
  const outcomes = { exact: ['Exact hit', 'Recruit'], overkill: ['Overkill', 'To discard'] };
  const [label, value] = forecast.defeat
    ? outcomes[forecast.defeat]
    : ['Shield', forecast.shield ?? battle.shield];
  if (forecast.recovered !== null) {
    effects.push(['hearts', `Recover ${forecast.recovered}`]);
  }
  if (forecast.drawn !== null) {
    effects.push(['diamonds', `Draw ${forecast.drawn}`]);
  }
  if (forecast.defeat && forecast.shield !== null) {
    effects.push(['spades', `Shield ${forecast.shield}`]);
  }
  if (forecast.doubled) {
    effects.push(['clubs', '×2 damage']);
  }
  if (forecast.blocked) {
    effects.push([battle.enemy.suit, 'Blocked']);
  }
  return (
    <>
      <div className="forecast">
        <dl>
          <dt>Enemy health</dt>
          <dd className="text-foreground">
            {battle.enemyHealth - battle.damageDealt} → {forecast.remaining}
          </dd>
        </dl>
        <dl>
          <dt>Incoming hit</dt>
          <dd className="text-primary">{forecast.incoming}</dd>
        </dl>
        <dl>
          <dt>{label}</dt>
          <dd className="text-foreground">
            {value}
            {forecast.defeat === 'exact' && <span className="sr-only"> to Tavern</span>}
          </dd>
        </dl>
      </div>
      <ul className="mt-1 flex flex-wrap gap-x-2 text-[13px] leading-4">
        {effects.map(([suit, effect]) => (
          <li key={suit} className="flex items-center gap-1">
            <img
              className="w-3 brightness-0 invert-[85%]"
              src={`${import.meta.env.BASE_URL}zonda/icons/${suit}.svg`}
              alt={suit}
            />
            {suit === 'clubs' && forecast.doubled && effects.length > 3 ? (
              <span>
                ×2<span className="sr-only"> damage</span>
              </span>
            ) : (
              effect
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

const waitingLabels = {
  turn: 'Choosing a play',
  'damage-discard': 'Defending',
  'choose-next-player': 'Choosing the next player',
};

export function DecisionArea(
  props: TableProps & { view: Extract<GameView, { status: 'active' }> },
) {
  const { view, selectedCardIds, onAction, actionPending, actionsDisabled, actionError } = props;
  const disabled = actionPending || actionsDisabled;
  const { previews } = usePreferences();
  const count = selectedCardIds.length;
  const quantity = `${count} ${count === 1 ? 'card' : 'cards'}`;
  const secondary = 'border-transparent px-1 text-base';
  let title;
  let detail;
  let actions;
  let counter = `${count} selected`;

  const { interaction, battle, viewer } = view;
  switch (interaction.kind) {
    case 'turn': {
      title = 'Your turn';
      const selection = evaluatePlaySelection(viewer.hand, selectedCardIds);
      if (selection.kind === 'invalid') {
        detail = <p className="text-danger">Invalid play: {selection.reason}</p>;
      } else if (selection.kind === 'valid' && previews.enabled) {
        detail = <Forecast view={view} play={selection.play} />;
      } else {
        detail = (
          <dl className="forecast [&_dd]:text-foreground">
            <div>
              <dt>Enemy health</dt>
              <dd>
                {Math.max(0, battle.enemyHealth - battle.damageDealt)} / {battle.enemyHealth}
              </dd>
            </div>
            <div>
              <dt>Attack</dt>
              <dd>{battle.enemyAttack}</dd>
            </div>
            <div>
              <dt>Shield</dt>
              <dd>{battle.shield}</dd>
            </div>
          </dl>
        );
      }
      actions = (
        <div className="grid grid-cols-[23%_1fr] gap-3">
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
        actions = (
          <Button
            className="w-full"
            disabled={disabled}
            onClick={() => onAction({ kind: 'accept-defeat' })}
          >
            Accept defeat
          </Button>
        );
        break;
      }
      detail =
        requiredDamage === 0 ? (
          <p data-verify="zero-damage">No cards need to be discarded.</p>
        ) : (
          <div className={covered ? 'text-card-selected' : 'text-foreground'}>
            <p className="flex items-center justify-between font-bold">
              Damage covered{' '}
              <span className="text-lg">
                <span data-verify="selected-damage">{damage}</span> /{' '}
                <span data-verify="required-damage">{requiredDamage}</span>
              </span>
            </p>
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
          {requiredDamage > 0 && (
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
        data-verify="decision"
        className="min-h-[88px] max-h-[max(88px,16dvh)] overflow-y-auto text-[15px]"
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="truncate font-display text-[23px] leading-7 font-bold">{title}</h2>
          <span className="shrink-0 text-muted-foreground">{counter}</span>
        </div>
        {detail}
      </div>
      <PlayerHand {...props} />
      {actions}
    </section>
  );
}
