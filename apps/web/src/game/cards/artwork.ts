import type { Card } from '@regicide/protocol';
import deck from './deck.json';

export const assets = `${import.meta.env.BASE_URL}zonda/`;
export function artwork(card?: Card) {
  if (!card) {
    return assets + deck.back;
  }
  if (card.kind === 'jester') {
    return assets + deck.jester;
  }
  return assets + deck[card.suit][card.kind === 'animal' ? 'ace' : card.rank];
}
