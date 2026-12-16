import type { ActiveGameView, GameView, PublicPlayer } from '@regicide/protocol';
import { AGENT_MODEL_INFO } from '@regicide/protocol';
import { playerLabel } from '../../game-session/player-label.ts';
import { useGamePresentation } from '../presentation/GamePresentationContext.ts';
import { gamePresentationAnchor } from '../presentation/game-presentation.types.ts';
import { easing, turnMotionTiming } from '../presentation/motion.ts';

const decisionLabels = {
  turn: 'Choosing a play',
  'damage-discard': 'Defending against the enemy',
  'choose-next-player': 'Choosing the next player',
} satisfies Record<ActiveGameView['currentDecision'], string>;

export function PlayerSeat({
  player,
  decision,
  color,
  local = false,
  elementRef,
}: {
  player: PublicPlayer;
  decision: ActiveGameView['currentDecision'] | null;
  color?: string | undefined;
  local?: boolean;
  elementRef?: (element: HTMLElement | null) => void;
}) {
  const active = decision !== null;
  const { displayedHandCounts, turnMotion } = useGamePresentation();
  const indicatorTiming = {
    transitionDuration: turnMotion
      ? `${active ? turnMotionTiming.activate : turnMotionTiming.settle}ms`
      : '0ms',
    transitionTimingFunction: `cubic-bezier(${easing.settle.join(', ')})`,
  };
  const handSize = local ? player.handSize : (displayedHandCounts?.[player.id] ?? player.handSize);
  const label = local ? playerLabel(player) : player.name;
  const modelLabel = player.controller === 'agent' ? AGENT_MODEL_INFO[player.model].label : null;
  if (!local) {
    return (
      <div
        ref={elementRef}
        role="group"
        title={modelLabel ? `${label} - ${modelLabel}` : label}
        aria-label={`${label}, ${handSize} cards${decision ? `, ${decisionLabels[decision]}` : ''}`}
        className="flex items-center gap-2"
      >
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full font-bold ring-2 ring-offset-2 transition-shadow ${color} ${active ? 'ring-card-selected ring-offset-header' : 'ring-transparent ring-offset-transparent'}`}
          style={indicatorTiming}
        >
          {Array.from(label)[0]?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <strong className="block truncate text-sm">{label}</strong>
          <span
            className="block text-xs whitespace-nowrap text-muted-foreground"
            data-verify="other-player-hand-count"
          >
            {handSize} cards
          </span>
        </div>
      </div>
    );
  }
  return (
    <div
      ref={elementRef}
      className={`flex min-w-0 flex-col items-center justify-center rounded-lg border px-2 py-1 text-xs transition-colors ${active ? 'border-card-selected bg-card-selected/10' : 'border-border bg-panel/60'}`}
      style={indicatorTiming}
      aria-label={`${label}${local ? ', your seat' : ''}${modelLabel ? `, model ${modelLabel}` : ''}, ${handSize} cards${decision ? `, current player, ${decisionLabels[decision]}` : ''}`}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-2">
        <span
          className="max-w-full truncate font-semibold"
          title={modelLabel ? `${label} - ${modelLabel}` : label}
        >
          {label}
          {local ? ' (You)' : ''}
        </span>
        <span
          className="whitespace-nowrap text-muted-foreground"
          data-verify={local ? undefined : 'other-player-hand-count'}
        >
          {handSize} cards
        </span>
      </div>
      {decision && (
        <span className="mt-1 w-full text-center text-[11px] leading-tight text-card-selected">
          {decisionLabels[decision]}
        </span>
      )}
    </div>
  );
}

export function PlayerArea({ view }: { view: GameView }) {
  const { registerAnchor } = useGamePresentation();
  const opponents = view.players.filter((player) => player.id !== view.viewer.id);
  if (!opponents.length) {
    return null;
  }
  const colors = ['bg-[#82482f]', 'bg-[#40596a]', 'bg-[#694358]'];
  return (
    <section className="flex min-w-0 flex-1 gap-2" aria-label="Other players">
      {opponents.map((player, index) => (
        <div key={player.id} className="min-w-0 flex-1">
          <PlayerSeat
            player={player}
            color={colors[index]}
            decision={
              view.status === 'active' && view.currentPlayerId === player.id
                ? view.currentDecision
                : null
            }
            elementRef={(element) =>
              registerAnchor(gamePresentationAnchor.player(player.id), element)
            }
          />
        </div>
      ))}
    </section>
  );
}
