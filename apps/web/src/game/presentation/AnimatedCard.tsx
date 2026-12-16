import type { Card } from '@regicide/protocol';
import type { CSSProperties } from 'react';
import { artwork } from '../cards/artwork.ts';
import { BattlefieldIndex } from '../cards/PlayingCard.tsx';
import { placementStyle, type CardGeometry } from './card-geometry.ts';
import { recoveryMotion, recoveryOffset, transformAt } from './motion.ts';

export type Appearance = { card?: Card; played?: boolean; covered?: boolean };

export function RecoveryStack({
  geometry,
  visibleCards,
  hidden,
}: {
  geometry: CardGeometry;
  visibleCards: number;
  hidden: boolean;
}) {
  return (
    <div
      className="absolute rounded-[7%/5%]"
      style={{
        ...placementStyle(geometry),
        boxShadow: recoveryMotion.restShadow,
        visibility: hidden ? 'hidden' : undefined,
      }}
    >
      {Array.from({ length: visibleCards }, (_, index) => {
        const layer = visibleCards - index - 1;
        return (
          <img
            key={layer}
            src={artwork()}
            alt=""
            className="absolute inset-0 size-full"
            style={{ transform: recoveryOffset(layer) }}
          />
        );
      })}
    </div>
  );
}

export function PlacementCard({
  card,
  geometry,
  hidden,
  kind,
}: {
  card: Card | null;
  geometry: CardGeometry;
  hidden: boolean;
  kind: 'placement' | 'damageDiscard' | 'deal' | 'enemyDeparture';
}) {
  return (
    <div
      className="absolute overflow-hidden rounded-[7%/5%] bg-card shadow-md [container-type:inline-size]"
      style={{ ...placementStyle(geometry), visibility: hidden ? 'hidden' : undefined }}
    >
      <img
        className="size-full"
        src={artwork(kind === 'deal' ? undefined : (card ?? undefined))}
        alt=""
      />
      {kind === 'deal' && card && (
        <img
          data-landing-face=""
          className="absolute inset-0 size-full opacity-0"
          src={artwork(card)}
          alt=""
        />
      )}
      {(kind === 'damageDiscard' || kind === 'enemyDeparture') && (
        <img
          data-landing-face=""
          className="absolute inset-0 size-full opacity-0"
          src={artwork()}
          alt=""
        />
      )}
      {kind === 'placement' && card && card.kind !== 'jester' && (
        <div data-landing-face="" className="absolute inset-0 opacity-0 [--play-width:100cqw]">
          <BattlefieldIndex card={card} />
        </div>
      )}
    </div>
  );
}

export function AnimatedCard({
  geometry,
  appearance,
}: {
  geometry: CardGeometry;
  appearance: Appearance;
}) {
  const { centerX, centerY, width, height } = geometry;
  const { card, played, covered } = appearance;
  const style = {
    left: centerX - width / 2,
    top: centerY - height / 2,
    width,
    height,
    transform: transformAt(geometry, geometry),
    '--play-width': `${width}px`,
    '--inset': `${covered ? width / 2 : 0}px`,
  } as CSSProperties;
  return (
    <div className="absolute rounded-[7%/5%] opacity-0 shadow-md" style={style}>
      {played && card && card.kind !== 'jester' ? (
        <BattlefieldIndex card={card} />
      ) : (
        <img className="size-full" src={artwork(card)} alt="" />
      )}
    </div>
  );
}
