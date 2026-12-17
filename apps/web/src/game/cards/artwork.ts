import type { Card } from '@regicide/protocol';
import deck from './deck.json';

export const assets = `${import.meta.env.BASE_URL}zonda/`;
const images = import.meta.glob<string>('../../zonda/cards/*.{webp,svg}', {
  eager: true,
  import: 'default',
});

function imageUrl(path: string) {
  const url = images[`../../zonda/${path}`];
  if (!url) {
    throw new Error(`Missing card artwork: ${path}`);
  }
  return url;
}

export function artwork(card?: Card) {
  if (!card) {
    return imageUrl(deck.back);
  }
  if (card.kind === 'jester') {
    return imageUrl(deck.jester);
  }
  return imageUrl(deck[card.suit][card.kind === 'animal' ? 'ace' : card.rank]);
}

export function warmCardArtwork() {
  const suits = [deck.hearts, deck.diamonds, deck.clubs, deck.spades];
  const first = [deck.back, ...suits.flatMap(({ jack, ace }) => [jack, ace])];
  const urls = new Set([...first.map(imageUrl), ...Object.values(images)]);
  for (const url of urls) {
    if (url.startsWith('data:')) {
      continue;
    }
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = url;
  }
}
