import { previewYield } from '@regicide/game-engine';
import type { ActiveGameView } from '@regicide/protocol';
import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../ui/Button.tsx';
import type { TableProps } from './table.types.ts';

type PromptProps = TableProps & { view: ActiveGameView };

export function YieldPrompt({ view, onAction, actionsDisabled, actionPending }: PromptProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { battle, viewer, interaction } = view;
  if (interaction.kind !== 'turn' || !interaction.canYield) {
    return null;
  }
  const disabled = actionsDisabled || actionPending;
  const { incoming, defense, shortfall, fatal } = previewYield(
    battle,
    viewer.hand,
    interaction.canUseSoloJester,
  );
  const damageNotice = incoming
    ? `You’ll still need to discard at least ${incoming} points to defend.`
    : 'You’ll take no damage.';
  const title = fatal ? 'Your team will lose' : 'Yield this turn?';
  return (
    <>
      <Button
        variant="secondary"
        className="border-transparent px-1 text-base"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        Yield
      </Button>
      <dialog
        ref={dialog}
        closedby="any"
        aria-label={title}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(356px,92%)] rounded-2xl border border-border bg-[#302923] p-5 text-foreground backdrop:bg-black/60"
      >
        {fatal && <p className="mb-2 text-xs font-bold text-primary">YIELD TURN</p>}
        <h2 className="font-display text-[26px]">{title}</h2>
        <p className="mt-2 text-muted-foreground">
          You won’t attack.{' '}
          {shortfall
            ? `Your hand is worth ${defense}, ${shortfall} short of the ${incoming} damage.${fatal ? '' : ' A Solo Jester may help.'}`
            : damageNotice}
        </p>
        <dl className="my-4 grid grid-cols-3 rounded-xl bg-black/25 py-2 text-center text-sm text-muted-foreground [&_dd]:text-lg [&_dd]:font-bold">
          <div>
            <dt>Attack</dt>
            <dd className="text-foreground">{battle.enemyAttack}</dd>
          </div>
          <div>
            <dt>Shield</dt>
            <dd className="text-foreground">{battle.shield}</dd>
          </div>
          <div>
            <dt>Incoming</dt>
            <dd className="text-primary">{incoming}</dd>
          </div>
        </dl>
        <div className={fatal ? 'grid gap-1' : 'grid grid-cols-[2fr_3fr] gap-3'}>
          <Button variant={fatal ? 'primary' : 'secondary'} onClick={() => dialog.current?.close()}>
            {fatal ? 'Cancel yield' : 'Cancel'}
          </Button>
          <Button
            variant={fatal ? 'secondary' : 'primary'}
            disabled={disabled}
            onClick={() => {
              if (!dialog.current?.open || disabled || !interaction.canYield) {
                return;
              }
              dialog.current.close();
              onAction({ kind: 'yield' });
            }}
          >
            {fatal ? 'Yield anyway' : 'Yield turn'}
          </Button>
        </div>
      </dialog>
    </>
  );
}

export function NextPlayerPrompt({ view, onAction, actionsDisabled, actionPending }: PromptProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<string>();
  const disabled = actionsDisabled || actionPending;
  useLayoutEffect(() => {
    if (!disabled) {
      dialog.current?.showModal();
    }
  }, [disabled]);
  const { interaction, players, viewer } = view;
  if (interaction.kind !== 'choose-next-player') {
    return null;
  }
  const eligible = players.filter((player) => interaction.eligiblePlayerIds.includes(player.id));
  const chosen = eligible.find((player) => player.id === target);
  return (
    <>
      <Button
        className="w-full"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        Choose next player
      </Button>
      <dialog
        ref={dialog}
        closedby="any"
        aria-label="Who plays next?"
        className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-[480px] rounded-t-3xl bg-[#302923] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-foreground backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[26px]">Who plays next?</h2>
          <button
            type="button"
            className="min-h-11 text-sm text-muted-foreground"
            onClick={() => dialog.current?.close()}
          >
            View hand
          </button>
        </div>
        <p className="text-muted-foreground">The enemy’s immunity is removed.</p>
        <div className="mt-4 mb-7 grid grid-cols-2 gap-3">
          {eligible.map(({ id, name, handSize }) => (
            <button
              key={id}
              type="button"
              aria-pressed={target === id}
              className="flex items-center justify-between gap-1 rounded-xl border border-border bg-black/15 px-3 py-2 text-left wrap-anywhere aria-pressed:border-primary aria-pressed:bg-primary/10"
              disabled={disabled}
              onClick={() => setTarget(id)}
            >
              <span>
                <strong>{id === viewer.id ? 'You' : name}</strong>
                <span className="block text-sm text-muted-foreground">
                  {handSize} {handSize === 1 ? 'card' : 'cards'}
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-primary">
                {target === id ? '◉' : '○'}
              </span>
            </button>
          ))}
        </div>
        <Button
          className="w-full wrap-anywhere"
          disabled={disabled || !chosen}
          onClick={() => {
            if (!dialog.current?.open || disabled || !chosen) {
              return;
            }
            dialog.current.close();
            onAction({ kind: 'choose-next-player', targetPlayerId: chosen.id });
          }}
        >
          {chosen ? `Give turn to ${chosen.name}` : 'Choose a player'}
        </Button>
      </dialog>
    </>
  );
}
