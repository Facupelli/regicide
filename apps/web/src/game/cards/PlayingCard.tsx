import type { Card } from '@regicide/protocol';
import deck from './deck.json';
import { cardLabel } from './card-label.ts';

type CardVariant = 'hand' | 'enemy' | 'played' | 'pile';

const assets = `${import.meta.env.BASE_URL}zonda/`;

function artwork(card?: Card) {
  if (!card) {
    return deck.back;
  }
  if (card.kind === 'jester') {
    return deck.jester;
  }
  return deck[card.suit][card.kind === 'animal' ? 'ace' : card.rank];
}

const sizes: Record<CardVariant, string> = {
  hand: 'w-[var(--hand-card-width,clamp(4.5rem,19vw,6.5rem))] shrink-0 lg:w-[clamp(4rem,6.4vw,5.5rem)]',
  enemy: 'w-[clamp(80px,min(27vw,13dvh),104px)]',
  played: 'w-(--play-width) shrink-0 not-last:mr-(--overlap) not-last:[--inset:var(--covered)]',
  pile: 'w-[var(--pile-card-width,36px)]',
};

function BattlefieldIndex({ card }: { card: Exclude<Card, { kind: 'jester' }> }) {
  const rank = card.kind === 'animal' ? 'A' : card.rank;
  const mark = typeof rank === 'string' ? rank.charAt(0) : rank;
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  return (
    <span
      aria-hidden="true"
      className={`flex size-full flex-col items-center justify-center gap-1 rounded-[7%/5%] bg-card pr-[var(--inset,0px)] font-display text-[calc(var(--play-width)*0.5)] leading-none font-bold uppercase ${red ? 'text-suit-red' : 'text-suit-black'}`}
    >
      {mark}
      <img
        className="w-[calc(var(--play-width)/3)]"
        src={`${assets}icons/${card.suit}.svg`}
        alt=""
        draggable={false}
      />
    </span>
  );
}

const cardStates = {
  normal: '',
  selected: '-translate-y-[18px] ring-3 ring-card-selected',
  unavailable: 'cursor-not-allowed brightness-75 grayscale',
  pending: 'cursor-wait brightness-75',
} as const;

export function PlayingCard({
  card,
  variant,
  label,
  selected = false,
  unavailableReason,
  disabled = false,
  onToggle,
  elementRef,
}: {
  card?: Card;
  variant: CardVariant;
  label?: string;
  selected?: boolean;
  unavailableReason?: string | undefined;
  disabled?: boolean;
  onToggle?: (() => void) | undefined;
  elementRef?: (element: HTMLElement | null) => void;
}) {
  const name = card ? cardLabel(card) : (label ?? 'Card back');
  let state: keyof typeof cardStates = 'normal';
  if (selected) {
    state = 'selected';
  } else if (unavailableReason) {
    state = 'unavailable';
  }
  const classes = [
    'relative block aspect-2/3 rounded-[7%/5%] shadow-md',
    sizes[variant],
    cardStates[state],
    variant === 'hand' &&
      'transition-[translate,box-shadow,filter] duration-150 motion-reduce:transition-none',
    onToggle &&
      !disabled &&
      !unavailableReason &&
      `cursor-pointer hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card-selected ${selected ? '' : 'hover:-translate-y-1'}`,
    disabled && cardStates.pending,
  ]
    .filter(Boolean)
    .join(' ');
  const face =
    variant === 'played' && card && card.kind !== 'jester' ? (
      <BattlefieldIndex card={card} />
    ) : (
      <img src={`${assets}${artwork(card)}`} className="size-full" alt="" draggable={false} />
    );

  if (onToggle) {
    return (
      <button
        ref={elementRef}
        type="button"
        className={classes}
        data-verify={variant === 'hand' && card ? 'hand-card' : undefined}
        aria-label={`${name}${unavailableReason ? `, unavailable: ${unavailableReason}` : ''}`}
        aria-pressed={selected}
        aria-disabled={Boolean(unavailableReason) || disabled}
        disabled={disabled}
        onClick={() => {
          if (!unavailableReason && !disabled) {
            onToggle();
          }
        }}
      >
        {face}
      </button>
    );
  }
  return (
    <span
      ref={elementRef}
      className={classes}
      role="img"
      aria-label={name}
      data-verify={
        card && variant !== 'pile'
          ? `${variant === 'played' ? 'current-play' : variant}-card`
          : undefined
      }
    >
      {face}
    </span>
  );
}
