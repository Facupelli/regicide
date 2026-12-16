import type { Card } from '@regicide/protocol';
import type { CSSProperties } from 'react';
import { artwork } from '../cards/artwork.ts';
import { BattlefieldIndex } from '../cards/PlayingCard.tsx';
import { placementStyle, type CardGeometry } from './card-geometry.ts';
import { recoveryMotion, recoveryOffset } from './motion.ts';
import type { CleanupLayer } from './timelines/card-sequence.ts';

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

export function EnemyRevealCard({
  card,
  geometry,
  hidden,
}: {
  card: Card;
  geometry: CardGeometry;
  hidden: boolean;
}) {
  const side = 'absolute inset-0 size-full rounded-[7%/5%] shadow-md backface-hidden';
  return (
    <div
      className="absolute [perspective:900px]"
      style={{ ...placementStyle(geometry), visibility: hidden ? 'hidden' : undefined }}
    >
      <div className="size-full transform-3d [transform:rotateY(180deg)]">
        <img className={`${side} [transform:rotateY(180deg)]`} src={artwork()} alt="" />
        <img className={side} src={artwork(card)} alt="" />
      </div>
    </div>
  );
}

export function CleanupStack({
  geometry,
  layers,
  hidden,
}: {
  geometry: CardGeometry;
  layers: readonly CleanupLayer[];
  hidden: boolean;
}) {
  return (
    <div
      className="absolute"
      style={{ ...placementStyle(geometry), visibility: hidden ? 'hidden' : undefined }}
    >
      {layers.map(({ card, covered, from }, index) => (
        <div
          key={index}
          className="absolute overflow-hidden rounded-[7%/5%] shadow-md"
          style={
            {
              ...placementStyle(from),
              '--play-width': `${from.width}px`,
              '--inset': `${covered ? from.width / 2 : 0}px`,
            } as CSSProperties
          }
        >
          {card && card.kind !== 'jester' ? (
            <BattlefieldIndex card={card} />
          ) : (
            <img className="size-full" src={artwork(card ?? undefined)} alt="" />
          )}
          {card && (
            <img
              data-landing-face=""
              className="absolute inset-0 size-full opacity-0"
              src={artwork()}
              alt=""
            />
          )}
        </div>
      ))}
    </div>
  );
}
