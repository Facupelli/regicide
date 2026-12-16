import { Component, createRef, type CSSProperties, type ReactNode } from 'react';
import { usePreferences } from '../preferences-context.ts';
import { duration, easing } from '../presentation/motion.ts';
import { evaluatePlaySelection, selectionMode } from '../interaction/selection.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { PlayingCard } from '../cards/PlayingCard.tsx';
import type { TableProps } from './table.types.ts';

type FanSlotProps = {
  layoutKey: string;
  redistribute: boolean;
  reducedMotion: boolean;
  offsetY: number;
  rotation: number;
  children: ReactNode;
};

type FanSnapshot = { x: number; y: number; rotation: string };

class FanSlot extends Component<FanSlotProps, unknown, FanSnapshot | null> {
  private element = createRef<HTMLDivElement>();
  private animation: Animation | undefined;

  override getSnapshotBeforeUpdate(previous: FanSlotProps): FanSnapshot | null {
    const element = this.element.current;
    if (
      !element ||
      previous.layoutKey === this.props.layoutKey ||
      !this.props.redistribute ||
      this.props.reducedMotion
    ) {
      return null;
    }
    const { left, top } = element.getBoundingClientRect();
    return {
      x: left,
      y: top,
      rotation: getComputedStyle(element).getPropertyValue('--hand-fan-rotation'),
    };
  }

  override componentDidUpdate(
    previous: FanSlotProps,
    _state: unknown,
    snapshot: FanSnapshot | null,
  ) {
    if (previous.layoutKey === this.props.layoutKey && !this.props.reducedMotion) {
      return;
    }
    this.animation?.cancel();
    this.animation = undefined;
    const element = this.element.current;
    if (!snapshot || !element) {
      return;
    }
    const { left, top } = element.getBoundingClientRect();
    const x = snapshot.x - left;
    const y = snapshot.y - top;
    const rotation = `${this.props.rotation}deg`;
    if (!x && !y && parseFloat(snapshot.rotation) === this.props.rotation) {
      return;
    }
    this.animation = element.animate(
      [
        { translate: `${x}px ${y}px`, '--hand-fan-rotation': snapshot.rotation },
        { translate: '0px 0px', '--hand-fan-rotation': rotation },
      ],
      {
        duration: duration.redistribution * 1000,
        easing: `cubic-bezier(${easing.settle.join(', ')})`,
      },
    );
  }

  override componentWillUnmount() {
    this.animation?.cancel();
  }

  override render() {
    const { offsetY, rotation, children } = this.props;
    return (
      <div
        ref={this.element}
        className="relative z-0 w-(--hand-card-width)"
        style={{ top: offsetY, '--hand-fan-rotation': `${rotation}deg` } as CSSProperties}
      >
        {children}
      </div>
    );
  }
}

export function PlayerHand({
  view,
  selectedCardIds,
  onToggleCard,
  actionPending,
  actionsDisabled,
}: TableProps) {
  const { registerAnchor, handRedistributionView, hiddenHandCards } = useGamePresentation();
  const { reduced, systemReduced } = usePreferences();
  const mode = selectionMode(view);
  const { hand } = view.viewer;
  const count = hand.length;
  const layoutKey = JSON.stringify(hand.map((card) => card.id));
  return (
    <section
      ref={(element) => registerAnchor(gamePresentationAnchor.localHand, element)}
      className="mx-auto mt-[calc(19px+var(--table-gap))] mb-[calc(14px+var(--table-gap))] grid w-[calc(100%-16px)] items-center justify-center"
      aria-label="Your hand"
      style={{
        maxWidth: `calc(${count} * var(--hand-card-width))`,
        minHeight: 'calc(1.5 * var(--hand-card-width))',
        gridTemplateColumns:
          count > 1 ? `repeat(${count - 1}, minmax(0, 1fr)) var(--hand-card-width)` : undefined,
      }}
    >
      {!count && <p className="w-max text-sm text-muted-foreground">No cards in hand.</p>}
      {hand.map((card, index) => {
        const selected = selectedCardIds.includes(card.id);
        const candidate =
          mode === 'attack' && selectedCardIds.length && !selected
            ? evaluatePlaySelection(hand, [...selectedCardIds, card.id])
            : null;
        const position = (2 * index - count + 1) / Math.max(4, count - 1);
        return (
          <div key={card.id} className="group contents">
            {candidate?.kind === 'invalid' && (
              <p className="absolute inset-x-5 bottom-full mb-2 z-10 hidden rounded-lg bg-panel p-2 text-sm text-foreground shadow-lg group-focus-within:block">
                {candidate.reason}
              </p>
            )}
            <FanSlot
              layoutKey={layoutKey}
              redistribute={handRedistributionView === view}
              reducedMotion={reduced.enabled || systemReduced}
              offsetY={position ** 2 * 9}
              rotation={position * 9}
            >
              <PlayingCard
                card={card}
                variant="hand"
                invisible={hiddenHandCards.has(card.id)}
                elementRef={(element) =>
                  registerAnchor(gamePresentationAnchor.card(card.id), element)
                }
                selected={selected}
                unavailableReason={candidate?.kind === 'invalid' ? candidate.reason : undefined}
                disabled={actionPending || actionsDisabled}
                onToggle={mode ? () => onToggleCard(card.id) : undefined}
              />
            </FanSlot>
          </div>
        );
      })}
    </section>
  );
}
