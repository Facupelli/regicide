import type { Card } from '@regicide/protocol';
import { useContext, useEffect, useRef, type CSSProperties } from 'react';
import { duration, easing, turnMotionTiming } from '../presentation/motion.ts';
import { InspectCard } from '../table/sheet-context.ts';
import { assets, artwork } from './artwork.ts';
import { cardLabel } from './card-label.ts';

type CardVariant = 'hand' | 'enemy' | 'played' | 'pile';

const sizes: Record<CardVariant, string> = {
  hand: 'w-[var(--hand-card-width,72px)] shrink-0',
  enemy: 'w-[clamp(64px,min(27vw,15dvh-21px),104px)]',
  played: 'w-(--play-width) shrink-0 not-last:mr-(--overlap) not-last:[--inset:var(--covered)]',
  pile: 'w-[var(--pile-card-width,36px)]',
};

export function BattlefieldIndex({ card }: { card: Exclude<Card, { kind: 'jester' }> }) {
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
  selected:
    'shadow-lg after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-3 after:ring-card-selected',
  unavailable: 'cursor-not-allowed brightness-75',
  pending: 'cursor-wait opacity-75',
} as const;

export function PlayingCard({
  card,
  variant,
  label,
  invisible = false,
  selected = false,
  unavailableReason,
  disabled = false,
  onToggle,
  elementRef,
}: {
  card?: Card;
  variant: CardVariant;
  label?: string;
  invisible?: boolean;
  selected?: boolean;
  unavailableReason?: string | undefined;
  disabled?: boolean;
  onToggle?: (() => void) | undefined;
  elementRef?: (element: HTMLElement | null) => void;
}) {
  const inspect = useContext(InspectCard);
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  function cancelHold() {
    window.clearTimeout(timer.current);
  }
  useEffect(() => cancelHold, [card?.id]);
  function open(button: HTMLButtonElement) {
    cancelHold();
    if (!card || !inspect || !button.isConnected) {
      return;
    }
    held.current = true;
    button.focus({ preventScroll: true });
    inspect(card);
  }
  const name = card ? cardLabel(card) : (label ?? 'Card back');
  let state: keyof typeof cardStates = 'normal';
  if (selected) {
    state = 'selected';
  } else if (unavailableReason) {
    state = 'unavailable';
  }
  const style =
    variant === 'hand'
      ? ({
          '--hand-card-lift': selected ? -18 : undefined,
          '--hand-rotation-factor': selected ? 0.5 : 1,
          '--hand-card-duration': `${selected ? duration.selection : duration.deselection}s`,
          '--hand-feedback-duration': `${turnMotionTiming.settle}ms`,
          '--hand-card-easing': `cubic-bezier(${(selected ? easing.pickup : easing.settle).join(', ')})`,
          transform: 'rotate(calc(var(--hand-fan-rotation, 0deg) * var(--hand-rotation-factor)))',
        } as CSSProperties)
      : undefined;
  const classes = [
    'relative block aspect-2/3 rounded-[7%/5%]',
    !selected && 'shadow-md',
    sizes[variant],
    invisible && 'invisible',
    cardStates[state],
    variant === 'hand' &&
      'translate-y-[calc(var(--hand-card-lift)*1px)] transition-[--hand-card-lift,--hand-rotation-factor,box-shadow,opacity] duration-[var(--hand-card-duration),var(--hand-card-duration),var(--hand-card-duration),var(--hand-feedback-duration)] ease-(--hand-card-easing) motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary',
    onToggle &&
      !disabled &&
      !unavailableReason &&
      `cursor-pointer ${selected ? '' : 'hover:[--hand-card-lift:-4]'}`,
    disabled && cardStates.pending,
  ]
    .filter(Boolean)
    .join(' ');
  const face =
    variant === 'played' && card && card.kind !== 'jester' ? (
      <BattlefieldIndex card={card} />
    ) : (
      <img src={artwork(card)} className="size-full" alt="" draggable={false} />
    );

  if (onToggle || (inspect && card && variant !== 'pile')) {
    return (
      <button
        ref={elementRef}
        type="button"
        style={style}
        className={`${classes} select-none [-webkit-touch-callout:none]`}
        data-verify={`${variant === 'played' ? 'current-play' : variant}-card`}
        aria-keyshortcuts="I"
        aria-description="Hold, right-click or press I to inspect"
        onPointerDown={(event) => {
          held.current = false;
          cancelHold();
          const button = event.currentTarget;
          if (event.button === 0 && event.isPrimary) {
            timer.current = window.setTimeout(() => open(button), 500);
          }
        }}
        onPointerLeave={cancelHold}
        onPointerUp={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(event) => {
          event.preventDefault();
          open(event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (
            event.key.toLowerCase() === 'i' &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey
          ) {
            event.preventDefault();
            open(event.currentTarget);
          }
        }}
        aria-label={`${name}${unavailableReason ? `, unavailable: ${unavailableReason}` : ''}`}
        aria-pressed={onToggle ? selected : undefined}
        aria-disabled={Boolean(unavailableReason) || disabled}
        disabled={disabled}
        onClick={(event) => {
          if (held.current && event.detail) {
            return;
          }
          if (!onToggle) {
            open(event.currentTarget);
            return;
          }
          if (unavailableReason) {
            event.currentTarget.focus();
          } else if (!disabled) {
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
      style={style}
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
