import {
  battleStats,
  previewAttack,
  setupGame,
  transition,
  validateCardPlay,
  type Card,
  type GameState,
} from '@regicide/game-engine';

type Active = Extract<GameState, { kind: 'active' }>;
type Position = {
  enemy: string;
  hands: string[];
  plays?: string[];
  discard?: number;
  jestersUsed?: 0 | 1 | 2;
  // Resolve the last attack with the engine when starting inside a decision.
  attack?: string;
};

const queen = { enemy: 'queen-clubs', plays: ['7s'], hands: ['6h 4c 4d 8c 9d 10s'], discard: 6 };
const recruit = { enemy: 'jack-hearts', hands: ['10c 10d ac 5s 4h 3d 8s'] };
const yieldTurn = { enemy: 'queen-hearts', hands: ['10h 5d 4s 3c', '7d 8c 9s 2h'] };
const fatal = { ...yieldTurn, hands: ['8h 6d', '7d 8c 9s 2h'] };
const defeat = { enemy: 'queen-diamonds', hands: ['2h 6s 8c'] };
const rescue = { ...defeat, attack: '2h' };
const jester = { enemy: 'jack-clubs', hands: ['j1 6c 7h 9s', '5d 3h 10s', '4h 5c 8d'] };
const full = { enemy: 'jack-spades', hands: ['ah ad ac as 10c 9h 8d 7s'] };
const waiting = { ...recruit, hands: ['10c 10d ac 5s 4h 3d 8s', '2s 2h 9c 6d 7h'] };
const history = {
  enemy: 'king-clubs',
  plays: ['2c 2d 2h 2s', '3s 3h 3d', 'ah', 'as', 'ad', 'ac', '4s'],
  hands: ['4d 4h 5s 6c 10d 7h'],
};
const victory = { enemy: 'king-hearts', plays: ['10s', '10d'], hands: ['10c 6h 7s 4d'] };

export const scenarios = new Map<string, Position>([
  ['queen-clubs', queen],
  ['immunity', queen],
  [
    'immunity-cancelled',
    { ...jester, hands: ['6c 7h 9s', ...jester.hands.slice(1)], plays: ['j1'] },
  ],
  ['capped-recovery', { ...queen, discard: 2 }],
  ['capped-draw', full],
  [
    'turn-outcomes',
    {
      enemy: 'jack-clubs',
      plays: ['6s', '4s'],
      hands: ['9s ah 3d 2d 10s', '7c 8h 5d 9c'],
      discard: 9,
    },
  ],
  ['exact-kill', recruit],
  ['overkill', recruit],
  ['defend-eight', { ...queen, attack: '6h' }],
  ['zero-damage', { enemy: 'jack-hearts', hands: ['10s 6h 8d 5c'], attack: '10s' }],
  ['no-defense', rescue],
  ['solo-empty-hand', { enemy: 'jack-hearts', hands: ['2h 4c 6s'], attack: '2h' }],
  ['solo-jester', { ...rescue, jestersUsed: 1 }],
  ['coop-jester', jester],
  ['normal-yield', yieldTurn],
  ['fatal-yield', fatal],
  ['stale-decision', yieldTurn],
  ['full-hand', full],
  ['inspection', { enemy: 'king-clubs', hands: ['ah 10d jack-spades queen-hearts 5s 6c 7d 8h'] }],
  ['waiting', waiting],
  ['turn-change', waiting],
  ['presentation', waiting],
  ['battle-history', history],
  [
    'battle-overflow',
    { ...history, plays: [...history.plays, '4d', '4h', '5s'], hands: ['6c 10d 7h'] },
  ],
  ['next-enemy', waiting],
  ['reconnect', history],
  ['solo-victory', victory],
  ['solo-silver', { ...victory, jestersUsed: 1 }],
  ['solo-bronze', { ...victory, jestersUsed: 2 }],
  ['coop-victory', { ...victory, hands: [...victory.hands, '3d 8h 9c'] }],
  ['solo-defeat', { ...defeat, jestersUsed: 2 }],
  ['coop-defeat', fatal],
]);

function key(card: Card): string {
  switch (card.kind) {
    case 'royal':
      return card.id;
    case 'jester':
      return `j${card.id.slice(-1)}`;
    case 'animal':
      return `a${card.suit[0]}`;
    case 'number':
      return `${card.rank}${card.suit[0]}`;
    default:
      throw new Error('Unknown card kind');
  }
}

// Allocate each physical card once from a real seeded deck. These positions are
// snapshots, not replays: no invented events or attribution precede the join.
export function dealPosition(position: Position, playerIds: string[]): Active {
  const initial = setupGame({ playerIds, rngState: 42 });
  if (initial.kind !== 'active' || playerIds.length !== position.hands.length)
    throw new Error('Invalid scenario seats');
  const { world } = initial;
  const royals = [world.battle.enemy, ...world.castle];
  const enemy = royals.find((card) => card.id === position.enemy);
  if (!enemy) throw new Error(`Unknown enemy: ${position.enemy}`);
  const remaining = royals.filter((card) => card !== enemy);
  const defeated = remaining.splice(
    0,
    enemy.rank === 'king' ? 11 : remaining.findIndex((card) => card.rank === enemy.rank),
  );
  const deck = new Map(
    [...world.tavern, ...world.players.flatMap((player) => player.hand), ...defeated].map(
      (card) => [key(card), card],
    ),
  );
  function take(group: string) {
    return group.split(' ').map((code) => {
      const card = deck.get(code);
      if (!card) throw new Error(`Unavailable scenario card: ${code}`);
      deck.delete(code);
      return card;
    });
  }
  const players = world.players.map(({ id, hand }, index) => {
    const cards = take(position.hands[index]!);
    if (cards.length > hand.length) throw new Error('Scenario hand exceeds limit');
    return { id, hand: cards };
  });
  const plays: Active['world']['battle']['plays'][number][] = [];
  const battle = { enemy, damageDealt: 0, plays };
  const { enemyHealth } = battleStats({ ...initial, world: { ...world, battle } });
  for (const group of position.plays ?? []) {
    const result = validateCardPlay(take(group));
    if (result.kind === 'invalid') throw new Error(`Invalid scenario play: ${group}`);
    const { play } = result;
    if (play.kind === 'attack') {
      const preview = previewAttack(battle, play, {
        handSizes: players.map((p) => p.hand.length),
        tavern: 0,
        discard: 0,
      });
      if (preview.defeat) throw new Error('Scenario battle already ended');
      battle.damageDealt = enemyHealth - preview.remaining;
    }
    plays.push(play);
  }
  const tavern = [...deck.values()];
  const discard = tavern.splice(0, position.discard ?? defeated.length);
  const state: Active = {
    ...initial,
    world: {
      ...world,
      players,
      battle,
      castle: remaining,
      tavern,
      discard,
      soloJestersUsed: position.jestersUsed ?? world.soloJestersUsed,
    },
  };
  if (!position.attack) return state;
  const card = players[0]!.hand.find((candidate) => key(candidate) === position.attack);
  if (!card) throw new Error('Missing scenario attack');
  const next = transition(state, {
    kind: 'play-cards',
    playerId: world.currentPlayer,
    cardIds: [card.id],
  });
  if (next.kind !== 'active') throw new Error('Scenario ended during setup');
  return next;
}
