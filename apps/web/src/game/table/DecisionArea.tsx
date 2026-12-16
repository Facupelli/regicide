import type { GameView } from '@regicide/protocol';
import { Button } from '../../ui/Button.tsx';
import { evaluatePlaySelection, selectedDamageValue } from '../interaction/selection.ts';
import { cardLabel } from '../cards/card-label.ts';
import { PlayerHand } from './PlayerHand.tsx';
import type { TableProps } from './table.types.ts';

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
      detail =
        selection.kind === 'invalid' ? (
          <p className="text-danger">Invalid play: {selection.reason}</p>
        ) : (
          <dl className="flex justify-between gap-2 text-[13px] leading-4 text-muted-foreground [&_dd]:text-lg [&_dd]:leading-5 [&_dd]:font-bold [&_dd]:text-foreground">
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
      actions = (
        <div className="grid grid-cols-[23%_1fr] gap-3">
          {interaction.canYield && (
            <Button
              variant="secondary"
              className={secondary}
              disabled={disabled}
              onClick={() => onAction({ kind: 'yield' })}
            >
              Yield
            </Button>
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
        <p className="flex min-h-[54px] items-center justify-center gap-3 font-bold text-muted-foreground">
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
      actions = (
        <div className="grid grid-cols-2 gap-3">
          {view.players
            .filter((player) => interaction.eligiblePlayerIds.includes(player.id))
            .map(({ id, name, handSize }) => (
              <button
                type="button"
                key={id}
                className="rounded-xl border border-border bg-panel px-3 py-2 text-left wrap-anywhere enabled:hover:border-primary enabled:hover:bg-muted disabled:opacity-50"
                disabled={disabled}
                onClick={() => onAction({ kind: 'choose-next-player', targetPlayerId: id })}
              >
                <strong>{id === viewer.id ? 'You' : name}</strong>
                <span className="block text-sm text-muted-foreground">
                  {handSize} {handSize === 1 ? 'card' : 'cards'}
                </span>
              </button>
            ))}
        </div>
      );
      break;
  }
  return (
    <section
      className="mt-auto px-5 pb-5 [@media(max-height:800px)]:pb-3"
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
      <div data-verify="decision" className="min-h-[69px] text-[15px]">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="font-display text-[23px] leading-7 font-bold wrap-anywhere">{title}</h2>
          <span className="shrink-0 text-muted-foreground">{counter}</span>
        </div>
        {detail}
      </div>
      <PlayerHand {...props} />
      {actions}
    </section>
  );
}
