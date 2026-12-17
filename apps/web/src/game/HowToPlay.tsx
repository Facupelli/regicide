import type { ReactNode } from 'react';
import { TableSheet } from './table/TableSheet.tsx';

export function HowToPlay({ trigger = 'How to play' }: { trigger?: ReactNode }) {
  return (
    <TableSheet title="How to play" trigger={trigger}>
      <div className="space-y-4 pb-4 [&_h3]:text-xl [&_h3]:font-bold">
        <p>
          Defeat all 12 enemies together. Keep your hand private. If anyone cannot cover an attack,
          everyone loses.
        </p>
        <h3>Play a card</h3>
        <p>
          Tap to select. Hold, right-click or press I on a card to inspect it. Attack for its value.
          Combine matching numbers up to a total of 10, or pair an Ace worth 1 with any non-Jester.
        </p>
        <h3>Apply each suit once</h3>
        <p>
          Use the total attack value. Hearts return random discards under the Tavern. Diamonds draw
          for the team. Clubs double damage. Spades reduce this enemy’s attack. The enemy blocks its
          own suit power.
        </p>
        <h3>Resolve the attack</h3>
        <p>
          If the enemy falls, play again. Deal exactly its remaining health to recruit it to the top
          of the Tavern. Jacks are worth 10, Queens 15 and Kings 20.
        </p>
        <p>
          Otherwise, discard cards worth at least the attack after shields. Yielding skips your
          attack, not the enemy’s.
        </p>
        <h3>Jesters</h3>
        <p>
          Play alone to cancel immunity, take no damage and choose who goes next. In solo play, use
          a Jester to discard and refill your hand instead.
        </p>
      </div>
    </TableSheet>
  );
}
