import type { Card } from '@regicide/protocol';
import type { CSSProperties } from 'react';
import { artwork } from '../cards/artwork.ts';
import { BattlefieldIndex } from '../cards/PlayingCard.tsx';
import { placementStyle, type CardGeometry } from './card-geometry.ts';
import { transformAt } from './motion.ts';

export type Appearance = { card?: Card; played?: boolean; covered?: boolean; recovery?: number };

export function PlacementCard({
  card,
  geometry,
  hidden,
  kind,
}: {
  card: Card | null;
  geometry: CardGeometry;
  hidden: boolean;
  kind: 'placement' | 'damageDiscard' | 'deal';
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
      {kind === 'damageDiscard' && (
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
  const { card, played, covered, recovery } = appearance;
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
      {recovery !== undefined && (
        <>
          {[1, 2].map((index) => (
            <img
              key={index}
              src={artwork()}
              alt=""
              className="absolute size-full"
              style={{ left: index * 3, top: -index * 3 }}
            />
          ))}
          <span className="absolute -top-9 left-1/2 -translate-x-1/2 rounded-full border border-card-border bg-panel px-2 py-0.5 text-sm font-bold whitespace-nowrap text-foreground shadow-md">
            +{recovery}
          </span>
        </>
      )}
    </div>
  );
}
