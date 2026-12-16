import type { GameView } from '@regicide/protocol';
import type { Ref } from 'react';
import { resultLandscape } from '../presentation/useResultReveal.ts';
import { Button } from '../../ui/Button.tsx';
import { BattleHistory } from './BattleHistory.tsx';

import type { TableProps } from './table.types.ts';

export function Results({
  view,
  history,
  onStartSolo,
  onReturnHome,
  sectionRef,
  transitioning,
}: Pick<TableProps, 'history' | 'onStartSolo' | 'onReturnHome'> & {
  view: Extract<GameView, { status: 'game-over' }>;
  sectionRef: Ref<HTMLElement>;
  transitioning: boolean;
}) {
  const solo = view.players.length === 1 ? view.players[0] : undefined;
  const won = view.result === 'win';
  const ranks = 'JJJJQQQQKKKK';
  // The revealed enemy is no longer in the Castle pile.
  const defeated = won ? ranks.length : ranks.length - view.castle.remainingCards - 1;
  return (
    <section
      ref={sectionRef}
      inert={transitioning}
      className={`flex h-full w-full flex-col overflow-y-auto text-center ${transitioning ? 'invisible pointer-events-none absolute inset-0' : 'bg-[#241f1b]'}`}
    >
      <header
        className={`relative isolate aspect-square min-h-36 w-full pt-[min(2.7dvh,24px)] ${won ? 'text-primary-foreground' : 'text-foreground'}`}
      >
        <img
          alt=""
          src={resultLandscape(view.result)}
          data-result-part="landscape"
          className="absolute inset-0 -z-10 size-full mask-b-from-90% object-cover object-[center_15%]"
        />
        <div data-result-part="heading">
          <p className="text-sm font-bold tracking-[0.25em]">ZONDA</p>
          <h1 className="font-display text-[clamp(44px,8dvh,60px)] leading-none">
            {won ? 'Victory' : 'Defeat'}
          </h1>
        </div>
      </header>
      <div className="flex flex-1 flex-col justify-between gap-[clamp(8px,5dvh-20px,20px)] px-6 py-[clamp(10px,6dvh-24px,26px)]">
        <div data-result-part="summary">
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
          <p className="mt-2 text-muted-foreground">
            {won
              ? `You defeated all twelve enemies${view.soloVictoryRank === 'gold' ? ' without using a Jester' : ''}.`
              : `The enemy had ${view.battle.enemyHealth - view.battle.damageDealt} health remaining.`}
          </p>
        </div>
        <div data-result-part="summary">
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
        <div
          data-result-part="actions"
          className="grid gap-[clamp(4px,5dvh-24px,16px)] text-primary"
        >
          <BattleHistory history={history} view={view} label="Battle history" />
          {solo && <Button onClick={() => onStartSolo(solo.name)}>New solo game</Button>}
          <button className="min-h-11 font-bold text-foreground" onClick={onReturnHome}>
            Back to home
          </button>
        </div>
      </div>
    </section>
  );
}
