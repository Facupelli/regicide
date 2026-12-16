import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Card } from '@regicide/protocol';
import { damageDiscardValue } from '@regicide/game-engine';
import { TableSheet } from '../table/TableSheet.tsx';
import { cardLabel } from './card-label.ts';
import { artwork } from './artwork.ts';

import { InspectCard } from '../table/sheet-context.ts';
const companions = { diamonds: 'Fox', clubs: 'Puma', hearts: 'Guanaco', spades: 'Condor' };
const powers = {
  diamonds:
    'Draw one card at a time, starting with you. The group draws up to the attack value. Skip anyone whose hand is full.',
  hearts:
    'Shuffle the discard pile. Return up to the attack value in cards under the Tavern before drawing.',
  clubs: 'Deal double the attack value in damage. Other suit powers still use the original value.',
  spades: 'Add the attack value to your shield. It protects everyone until this enemy falls.',
};

export function Inspection({ children }: { children: ReactNode }) {
  const [card, setCard] = useState<Card | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  function inspect(next: Card) {
    flushSync(() => setCard(next));
    dialog.current?.showModal();
  }
  return (
    <InspectCard value={inspect}>
      {children}
      <TableSheet
        dialogRef={dialog}
        onClose={() => {
          if (!dialog.current?.open) {
            setCard(null);
          }
        }}
        title={
          card
            ? cardLabel(card)
                .replace('Animal Companion', 'Ace')
                .replace(/\b(?!of\b)\w/g, (c) => c.toUpperCase())
            : 'Inspect card'
        }
      >
        {card && (
          <div className="pb-8 pt-3">
            <img
              className="mx-auto mb-[min(3dvh,28px)] w-[min(24dvh,142px)] rounded-lg shadow-md"
              src={artwork(card)}
              alt=""
            />
            {card.kind === 'jester' ? (
              <p>
                Play alone to cancel immunity and choose the next player. No damage is dealt or
                taken. Worth 0 in defense.
              </p>
            ) : (
              <>
                <p className="mb-2 text-sm font-bold uppercase text-primary">
                  {card.kind === 'animal'
                    ? `Animal companion · ${companions[card.suit]}`
                    : `Card value · ${damageDiscardValue(card)}`}
                </p>
                {card.kind === 'animal' && (
                  <p>Play alone or with one non-Jester card. The Ace adds 1 to the attack.</p>
                )}
                <h3 className="mt-5 mb-1 border-t border-border pt-4 font-display text-xl">
                  <span className="capitalize">{card.suit.slice(0, -1)}</span> power
                </h3>
                <p className="text-muted-foreground">{powers[card.suit]}</p>
              </>
            )}
          </div>
        )}
      </TableSheet>
    </InspectCard>
  );
}
