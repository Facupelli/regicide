import type { GameView } from '@regicide/protocol';
import { Button } from '../../ui/Button.tsx';
import { BattleHistory } from './BattleHistory.tsx';

export function Results({
  view,
  onReturnHome,
}: {
  view: Extract<GameView, { status: 'game-over' }>;
  onReturnHome: () => void;
}) {
  const won = view.result === 'win';
  const scene = won ? 'victory' : 'defeat';
  const ranks = 'JJJJQQQQKKKK';
  // The revealed enemy is no longer in the Castle pile.
  const defeated = won ? ranks.length : ranks.length - view.castle.remainingCards - 1;
  return (
    <section className="flex min-h-(--screen-height) w-full flex-col bg-[#241f1b] text-center">
      <header
        className={`relative isolate aspect-square w-full pt-6 ${won ? 'text-primary-foreground' : 'text-foreground'}`}
      >
        <img
          alt=""
          src={`${import.meta.env.BASE_URL}zonda/scenes/${scene}.webp`}
          className="absolute inset-0 -z-10 size-full mask-b-from-90%"
        />
        <p className="text-sm font-bold tracking-[0.25em]">ZONDA</p>
        <h1 className="font-display text-6xl">{won ? 'Victory' : 'Defeat'}</h1>
      </header>
      <div className="flex flex-1 flex-col justify-between gap-5 px-6 pt-6 pb-8">
        <div>
          <p
            className={`text-sm font-bold wrap-anywhere uppercase ${won ? 'text-amber-300' : 'text-sky-200'}`}
          >
            {view.players.length === 1
              ? `Solo${won && view.soloVictoryRank ? ` / ${view.soloVictoryRank}` : ''}`
              : view.players.map((player) => player.name).join(' + ')}
          </p>
          <h2 className="mt-3 font-display text-[23px]">
            {won ? (
              'The castle is clear'
            ) : (
              <>
                Stopped by the <span className="capitalize">{view.battle.enemy.rank}</span> of{' '}
                <span className="capitalize">{view.battle.enemy.suit}</span>
              </>
            )}
          </h2>
          {won && <p className="mt-2 text-muted-foreground">You defeated all twelve enemies.</p>}
        </div>
        <div>
          <p className="flex justify-between font-bold">
            Enemies defeated{' '}
            <span>
              {defeated} / {ranks.length}
            </span>
          </p>
          <div aria-hidden="true" className="mt-2 grid grid-cols-12 gap-1">
            {Array.from(ranks, (rank, index) => (
              <span
                key={index}
                className={`rounded border py-1 font-display ${index < defeated ? 'border-card bg-card text-card-foreground' : 'border-muted text-border'}`}
              >
                {rank}
              </span>
            ))}
          </div>
        </div>
        <div className="grid gap-4 text-primary">
          {!won && <BattleHistory battle={view.battle} label="Battle history" />}
          <Button onClick={onReturnHome}>Back to home</Button>
        </div>
      </div>
    </section>
  );
}
