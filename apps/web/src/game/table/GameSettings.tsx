import { useContext, useRef, useState } from 'react';
import { Button } from '../../ui/Button.tsx';
import { HowToPlay } from '../HowToPlay.tsx';
import { usePreferences } from '../preferences-context.ts';
import { InspectCard } from './sheet-context.ts';
import { cardLabel } from '../cards/card-label.ts';
import { TableSheet } from './TableSheet.tsx';
import type { ActiveGameView, PlayerCommand } from '@regicide/protocol';

export function GameSettings({
  view,
  actionsDisabled,
  onAction,
  onEndCoop,
}: {
  view: ActiveGameView;
  actionsDisabled: boolean;
  onAction: (command: PlayerCommand) => void;
  onEndCoop: (() => Promise<void>) | undefined;
}) {
  const settings = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const { previews, reduced, systemReduced } = usePreferences();
  const inspect = useContext(InspectCard);
  const solo = view.soloJestersRemaining !== null;
  const [endRequest, setEndRequest] = useState<
    { status: 'idle' | 'pending' } | { status: 'error'; message: string }
  >({ status: 'idle' });

  async function endGame() {
    if (solo) {
      confirmation.current?.close();
      settings.current?.close();
      onAction({ kind: 'end-game' });
    } else if (onEndCoop && endRequest.status !== 'pending') {
      setEndRequest({ status: 'pending' });
      try {
        await onEndCoop();
      } catch (error) {
        setEndRequest({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not end the game.',
        });
      }
    }
  }

  return (
    <TableSheet
      title="Game settings"
      trigger={
        <>
          <span aria-hidden="true">☰</span>
          <span className="sr-only">Game menu</span>
        </>
      }
      dialogRef={settings}
      footer="Back to game"
      footerActions={
        (solo || onEndCoop) && (
          <div className="mt-2 text-center font-bold text-danger [&>button]:w-full">
            <TableSheet
              title="End this game?"
              trigger="End game"
              dialogRef={confirmation}
              footer="Cancel"
            >
              <p className="mb-4 text-foreground">
                {solo
                  ? 'Ending this run counts as a defeat.'
                  : 'This deletes the game and returns all players to the entry screen.'}
              </p>
              {endRequest.status === 'error' && <p role="alert">{endRequest.message}</p>}
              <Button
                className="w-full"
                disabled={solo ? actionsDisabled : endRequest.status === 'pending'}
                onClick={() => void endGame()}
              >
                {endRequest.status === 'pending' ? 'Ending game…' : 'End game'}
              </Button>
            </TableSheet>
          </div>
        )
      }
    >
      <p className="mt-3 text-sm font-bold uppercase text-primary">On this device</p>
      {[
        { name: 'Play previews', setting: previews, hint: 'Show the effects of selected cards.' },
        {
          name: 'Reduce motion',
          setting: reduced,
          hint: systemReduced
            ? 'Already reduced by your device.'
            : 'Use shorter, simpler transitions.',
        },
      ].map(({ name, setting, hint }) => (
        <button
          key={name}
          type="button"
          role="switch"
          aria-label={name}
          aria-checked={setting.enabled}
          onClick={setting.toggle}
          className="flex min-h-[92px] w-full items-center justify-between gap-2 border-b border-border py-3 text-left"
        >
          <span>
            <strong className="block text-lg">{name}</strong>
            <span className="text-[15px] text-muted-foreground">{hint}</span>
          </span>
          <span
            className={`flex h-7 w-12 shrink-0 rounded-full p-[3px] ${setting.enabled ? 'justify-end bg-primary' : 'bg-[#75695f]'}`}
          >
            <span
              className={`size-[22px] rounded-full ${setting.enabled ? 'bg-header' : 'bg-card'}`}
            />
          </span>
        </button>
      ))}
      <div className="flex flex-col divide-y divide-border text-lg font-bold [&>button]:min-h-12 [&>button]:text-left [&>button]:after:float-right [&>button]:after:text-primary [&>button]:after:content-['›']">
        <HowToPlay />
        <TableSheet title="Inspect hand" trigger="Inspect hand">
          {view.viewer.hand.length === 0 && <p>No cards in hand.</p>}
          {view.viewer.hand.map((card) => (
            <button
              key={card.id}
              className="block min-h-12 w-full border-b border-border text-left"
              onClick={(event) => {
                event.currentTarget.focus();
                inspect?.(card);
              }}
            >
              {cardLabel(card)}
            </button>
          ))}
        </TableSheet>
        <TableSheet title="Players" trigger="Players">
          {view.players.map((player) => (
            <p key={player.id} className="border-b border-muted py-5 wrap-anywhere">
              {player.name}
              {player.id === view.viewer.id && ' (You)'} · {player.handSize} cards
            </p>
          ))}
        </TableSheet>
      </div>
    </TableSheet>
  );
}
