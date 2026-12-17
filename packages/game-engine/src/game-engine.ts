import type {
  Action,
  AttackCard,
  AttackPlay,
  Battle,
  Card,
  ChooseNextPlayer,
  Decision,
  DiscardForDamage,
  EnemyRank,
  GameState,
  HistoricalPlay,
  JesterCard,
  NumberCombo,
  PlayCards,
  Player,
  RoyalCard,
  Suit,
  UseSoloJester,
  World,
  YieldTurn,
} from './game-engine.types.ts';
import { maxHandSize } from './player-count-rules.ts';
import { shuffle } from './shuffle.ts';

export class IllegalActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IllegalActionError';
  }
}

export type DomainOutcome =
  | Readonly<{
      kind: 'cards-played';
      playerId: string;
      cards: readonly (AttackCard | JesterCard)[];
    }>
  | Readonly<{ kind: 'hearts-recovered'; count: number }>
  | Readonly<{ kind: 'diamonds-drawn'; recipientIds: readonly string[] }>
  | Readonly<{ kind: 'damage-discarded'; playerId: string; cards: readonly Card[] }>
  | Readonly<{
      kind: 'enemy-defeated';
      enemy: RoyalCard;
      destination: 'discard' | 'tavern';
      discardedCards: readonly (AttackCard | JesterCard)[];
    }>;

export type TransitionResult = Readonly<{ state: GameState; outcomes: readonly DomainOutcome[] }>;

export function transition(state: GameState, action: Action): GameState {
  return transitionWithOutcomes(state, action).state;
}

export function transitionWithOutcomes(state: GameState, action: Action): TransitionResult {
  return transitionCore(state, action);
}

function transitionCore(state: GameState, action: Action): TransitionResult {
  if (state.kind === 'game-over') {
    throw new IllegalActionError('The game is over');
  }

  const { world, decision } = state;
  const player = world.players.find((candidate) => candidate.id === world.currentPlayer);
  if (!player) {
    throw new Error('The current player is not in the game');
  }
  if (action.playerId !== world.currentPlayer) {
    throw new IllegalActionError('Only the current player can act');
  }

  if (action.kind === 'end-game') {
    if (world.players.length !== 1) {
      throw new IllegalActionError('Only solo games can be ended early');
    }
    return { state: { kind: 'game-over', world, result: 'loss' }, outcomes: [] };
  }
  if (action.kind === 'accept-defeat') {
    if (!canAcceptDefeatForPlayer(world, player, decision)) {
      throw new IllegalActionError(
        'Defeat can only be accepted when a Jester is the only survival action',
      );
    }
    return { state: { kind: 'game-over', world, result: 'loss' }, outcomes: [] };
  }

  switch (decision.kind) {
    case 'await-turn-action':
      if (
        action.kind !== 'play-cards' &&
        action.kind !== 'yield' &&
        action.kind !== 'use-solo-jester'
      )
        throw new IllegalActionError(
          `Action ${action.kind} is not valid while awaiting a turn action`,
        );
      return handleTurnAction(world, player, action);
    case 'await-retaliation-action':
      if (action.kind !== 'discard-for-damage' && action.kind !== 'use-solo-jester')
        throw new IllegalActionError(`Action ${action.kind} is not valid during retaliation`);
      return handleRetaliationAction(world, player, decision, action);
    case 'await-next-player-choice':
      if (action.kind !== 'choose-next-player')
        throw new IllegalActionError(
          `Action ${action.kind} is not valid while awaiting a next-player choice`,
        );
      return { state: handleNextPlayerChoice(world, action), outcomes: [] };
  }

  return assertNever(decision);
}

function handleTurnAction(
  world: World,
  player: Player,
  action: PlayCards | YieldTurn | UseSoloJester,
): TransitionResult {
  if (action.kind === 'use-solo-jester') {
    return { state: enterTurn(replaceSoloHand(world, player)), outcomes: [] };
  }

  if (action.kind === 'yield') {
    if (!isYieldAllowedByStreak(world)) {
      throw new IllegalActionError('Every other player yielded on their previous turn');
    }
    return {
      state: resolveRetaliation({ ...world, consecutiveYields: world.consecutiveYields + 1 }),
      outcomes: [],
    };
  }

  const play = validatePlay(player, action);
  const worldAfterPlay = applyPlay(world, player, play);
  const played: DomainOutcome = {
    kind: 'cards-played',
    playerId: player.id,
    cards: cardsInPlay(play),
  };
  switch (play.kind) {
    case 'jester':
      return {
        state: {
          kind: 'active',
          world: worldAfterPlay,
          decision: { kind: 'await-next-player-choice' },
        },
        outcomes: [played],
      };
    case 'attack': {
      const immediate = resolveImmediateSuitPower(worldAfterPlay, play);
      const resolved = resolveAfterPlay(immediate.world, play);
      return {
        state: resolved.state,
        outcomes: [played, ...immediate.outcomes, ...resolved.outcomes],
      };
    }
  }
  return assertNever(play);
}

function replaceSoloHand(world: World, player: Player): World {
  if (!hasSoloJester(world)) throw new IllegalActionError('No solo Jester available');
  const drawCount = Math.min(maxHandSize(world.players.length), world.tavern.length);
  return {
    ...world,
    soloJestersUsed: world.soloJestersUsed === 0 ? 1 : 2,
    players: world.players.map((candidate) =>
      candidate.id === player.id
        ? { ...candidate, hand: world.tavern.slice(0, drawCount) }
        : candidate,
    ),
    discard: [...world.discard, ...player.hand],
    tavern: world.tavern.slice(drawCount),
  };
}

function hasSoloJester(world: World): boolean {
  return world.players.length === 1 && world.soloJestersUsed !== null && world.soloJestersUsed < 2;
}

function handleNextPlayerChoice(world: World, action: ChooseNextPlayer): GameState {
  if (!world.players.some((player) => player.id === action.targetPlayerId)) {
    throw new IllegalActionError('The chosen player is not in the game');
  }
  return enterTurn({ ...world, currentPlayer: action.targetPlayerId });
}

function handleRetaliationAction(
  world: World,
  player: Player,
  decision: Extract<Decision, { kind: 'await-retaliation-action' }>,
  action: DiscardForDamage | UseSoloJester,
): TransitionResult {
  if (action.kind === 'use-solo-jester') {
    return { state: resolveRetaliation(replaceSoloHand(world, player)), outcomes: [] };
  }
  if (decision.requiredDamage === 0) {
    if (action.cardIds.length > 0)
      throw new IllegalActionError('No cards need to be discarded for zero damage');
    return { state: enterTurn({ ...world, currentPlayer: nextPlayer(world) }), outcomes: [] };
  }
  const selected = selectedCardsFromHand(player.hand, action.cardIds);
  if (
    selected.reduce((total, card) => total + damageDiscardValue(card), 0) < decision.requiredDamage
  ) {
    throw new IllegalActionError('Selected cards do not absorb enough damage');
  }

  const discardedIds = new Set(action.cardIds);
  return {
    state: enterTurn({
      ...world,
      players: world.players.map((candidate) =>
        candidate.id === player.id
          ? { ...candidate, hand: candidate.hand.filter((card) => !discardedIds.has(card.id)) }
          : candidate,
      ),
      currentPlayer: nextPlayer(world),
      discard: [...world.discard, ...selected],
    }),
    outcomes: [{ kind: 'damage-discarded', playerId: player.id, cards: selected }],
  };
}

function isYieldAllowedByStreak(world: World): boolean {
  return world.consecutiveYields < world.players.length - 1;
}

export function canYield(state: Extract<GameState, { kind: 'active' }>): boolean {
  return state.decision.kind === 'await-turn-action' && isYieldAllowedByStreak(state.world);
}

export function canUseSoloJester(state: Extract<GameState, { kind: 'active' }>): boolean {
  return (
    (state.decision.kind === 'await-turn-action' ||
      state.decision.kind === 'await-retaliation-action') &&
    hasSoloJester(state.world)
  );
}

function hasLegalCardPlay(player: Player): boolean {
  // Every card currently supported in a player's hand can be played alone.
  return player.hand.length > 0;
}

function enterTurn(world: World): GameState {
  const player = world.players.find((candidate) => candidate.id === world.currentPlayer);
  if (!player) throw new Error('The current player is not in the game');
  if (!isYieldAllowedByStreak(world) && !hasLegalCardPlay(player) && !hasSoloJester(world)) {
    return { kind: 'game-over', world, result: 'loss' };
  }
  return { kind: 'active', world, decision: { kind: 'await-turn-action' } };
}

export type PlayValidation =
  | Readonly<{ kind: 'valid'; play: HistoricalPlay }>
  | Readonly<{
      kind: 'invalid';
      reason:
        | 'empty'
        | 'duplicate'
        | 'too-many'
        | 'jester-pair'
        | 'animal-pair'
        | 'combo-too-large'
        | 'combo-mixed-ranks'
        | 'unsupported-pair';
    }>;

/** Checks whether these cards form a legal play, independent of turn ownership and game state. */
export function validateCardPlay(cards: readonly Card[]): PlayValidation {
  if (cards.length === 0) return { kind: 'invalid', reason: 'empty' };
  if (new Set(cards.map((card) => card.id)).size !== cards.length) {
    return { kind: 'invalid', reason: 'duplicate' };
  }
  if (cards.length > 4) return { kind: 'invalid', reason: 'too-many' };
  if (cards.length === 1) {
    const [card] = cards;
    if (card) return { kind: 'valid', play: validateSinglePlay(card) };
  }

  if (cards.length === 2) {
    const [first, second] = cards;
    if (first && second && isAttackCard(first) && isAttackCard(second)) {
      if (first.kind === 'animal') {
        return { kind: 'valid', play: { kind: 'attack', cards: [first, second] } };
      }
      if (second.kind === 'animal') {
        return { kind: 'valid', play: { kind: 'attack', cards: [first, second] } };
      }
    }
  }
  if (isNumberCombo(cards)) return { kind: 'valid', play: { kind: 'attack', cards } };
  if (cards.some((card) => card.kind === 'jester')) {
    return { kind: 'invalid', reason: 'jester-pair' };
  }
  if (cards.some((card) => card.kind === 'animal')) {
    return { kind: 'invalid', reason: 'animal-pair' };
  }
  const [first] = cards;
  if (first?.kind === 'number' && cards.every((card) => card.kind === 'number')) {
    return {
      kind: 'invalid',
      reason: cards.every((card) => card.rank === first.rank)
        ? 'combo-too-large'
        : 'combo-mixed-ranks',
    };
  }
  return { kind: 'invalid', reason: 'unsupported-pair' };
}

function validatePlay(player: Player, action: PlayCards): HistoricalPlay {
  const result = validateCardPlay(selectedCardsFromHand(player.hand, action.cardIds));
  if (result.kind === 'valid') return result.play;
  switch (result.reason) {
    case 'empty':
      throw new IllegalActionError('Select a card to play');
    case 'duplicate':
      throw new IllegalActionError("Select distinct cards from the current player's hand");
    case 'too-many':
      throw new IllegalActionError('At most four cards can be played together');
    default:
      throw new IllegalActionError(
        'Only Animal Companion pairs or same-rank numbered combos of value 10 or less are supported',
      );
  }
}

function validateSinglePlay(card: Card): HistoricalPlay {
  switch (card.kind) {
    case 'number':
    case 'animal':
    case 'royal':
      return { kind: 'attack', cards: [card] };
    case 'jester':
      return { kind: 'jester', card };
  }
  return assertNever(card);
}

function isNumberCombo(cards: readonly Card[]): cards is NumberCombo {
  const [first] = cards;
  return (
    cards.length >= 2 &&
    cards.length <= 4 &&
    first?.kind === 'number' &&
    cards.every((card) => card.kind === 'number' && card.rank === first.rank) &&
    first.rank * cards.length <= 10
  );
}

function isAttackCard(card: Card): card is AttackCard {
  return card.kind === 'number' || card.kind === 'animal' || card.kind === 'royal';
}

function applyPlay(world: World, player: Player, play: HistoricalPlay): World {
  const ids = new Set(cardsInPlay(play).map((card) => card.id));
  return {
    ...world,
    players: world.players.map((candidate) =>
      candidate.id === player.id
        ? { ...candidate, hand: candidate.hand.filter((held) => !ids.has(held.id)) }
        : candidate,
    ),
    consecutiveYields: 0,
    battle: { ...world.battle, plays: [...world.battle.plays, play] },
  };
}

function cardsInPlay(play: HistoricalPlay): readonly (AttackCard | JesterCard)[] {
  switch (play.kind) {
    case 'attack':
      return play.cards;
    case 'jester':
      return [play.card];
  }
  return assertNever(play);
}

type PlayedAttack = { kind: 'attack'; cards: readonly AttackCard[] };
type PublicBattle = Pick<Battle, 'enemy' | 'damageDealt'> & {
  plays: readonly (PlayedAttack | { kind: 'jester' })[];
};

function playAttackValue(play: PlayedAttack): number {
  return play.cards.reduce((total, card) => total + attackValue(card), 0);
}

function playSuits(play: PlayedAttack): ReadonlySet<Suit> {
  return new Set(play.cards.map((card) => card.suit));
}

function immediatePowers(battle: PublicBattle, play: AttackPlay) {
  const suits = playSuits(play);
  const value = playAttackValue(play);
  return {
    heal: suits.has('hearts') && suitPowerActive(battle, 'hearts') ? value : 0,
    draw: suits.has('diamonds') && suitPowerActive(battle, 'diamonds') ? value : 0,
  };
}

/** Requires only public counts before the play, never the contents of a hidden pile. */
export function previewAttack(
  battle: PublicBattle,
  play: AttackPlay,
  counts: {
    handSizes: readonly number[];
    tavern: number;
    discard: number;
  },
) {
  const { heal, draw } = immediatePowers(battle, play);
  const recovered = Math.min(heal, counts.discard);
  const limit = maxHandSize(counts.handSizes.length);
  const capacity = counts.handSizes.reduce((sum, size) => sum + limit - size, play.cards.length);
  const drawn = Math.min(draw, counts.tavern + recovered, capacity);
  const after = { ...battle, plays: [...battle.plays, play] };
  const { damageDealt, remaining, defeat } = attackResult(after, play);
  const shield = activeShield(after);
  const suits = playSuits(play);
  return {
    damage: damageDealt - battle.damageDealt,
    remaining,
    defeat,
    incoming: defeat ? 0 : retaliationDamage(enemyAttack(battle.enemy), shield),
    recovered: heal ? recovered : null,
    drawn: draw ? drawn : null,
    shield: suits.has('spades') && suitPowerActive(after, 'spades') ? shield : null,
    doubled: suits.has('clubs') && suitPowerActive(after, 'clubs'),
    blocked: suits.has(battle.enemy.suit) && !immunityCancelled(battle),
  };
}

function resolveImmediateSuitPower(
  world: World,
  play: AttackPlay,
): Readonly<{ world: World; outcomes: readonly DomainOutcome[] }> {
  let result = world;
  const outcomes: DomainOutcome[] = [];
  const powers = immediatePowers(world.battle, play);
  if (powers.heal) {
    const heal = resolveHeartHeal(result, powers.heal);
    result = heal.world;
    if (heal.recoveredCount > 0) {
      outcomes.push({ kind: 'hearts-recovered', count: heal.recoveredCount });
    }
  }
  if (powers.draw) {
    const draw = resolveDiamondDraw(result, powers.draw);
    result = draw.world;
    if (draw.recipientIds.length > 0) {
      outcomes.push({ kind: 'diamonds-drawn', recipientIds: draw.recipientIds });
    }
  }
  return { world: result, outcomes };
}

function resolveHeartHeal(
  world: World,
  healCount: number,
): Readonly<{ world: World; recoveredCount: number }> {
  const { cards, rngState } = shuffle(world.discard, world.rngState);
  const healed = Math.min(healCount, cards.length);
  return {
    world: {
      ...world,
      discard: cards.slice(healed),
      tavern: [...world.tavern, ...cards.slice(0, healed)],
      rngState,
    },
    recoveredCount: healed,
  };
}

function resolveDiamondDraw(
  world: World,
  drawCount: number,
): Readonly<{ world: World; recipientIds: readonly string[] }> {
  const recipientIds: string[] = [];
  const handLimit = maxHandSize(world.players.length);
  const players: Player[] = world.players.map((player) => ({ ...player, hand: [...player.hand] }));
  let playerIndex = players.findIndex((player) => player.id === world.currentPlayer);
  if (playerIndex < 0) throw new Error('The current player is not in the game');
  let drawn = 0;

  while (
    drawn < drawCount &&
    drawn < world.tavern.length &&
    players.some((player) => player.hand.length < handLimit)
  ) {
    const player = players[playerIndex];
    if (!player) throw new Error('The drawing player is not in the game');
    if (player.hand.length < handLimit) {
      const card = world.tavern[drawn];
      if (!card) throw new Error('The Tavern has no card to draw');
      players[playerIndex] = { ...player, hand: [...player.hand, card] };
      recipientIds.push(player.id);
      drawn++;
    }
    playerIndex = (playerIndex + 1) % players.length;
  }

  return { world: { ...world, players, tavern: world.tavern.slice(drawn) }, recipientIds };
}

function attackResult(battle: PublicBattle, play: AttackPlay) {
  const damageDealt = battle.damageDealt + attackDamage(battle, play);
  const health = enemyHealth(battle.enemy);
  let defeat: DefeatKind | null = null;
  if (damageDealt >= health) defeat = damageDealt === health ? 'exact' : 'overkill';
  return { damageDealt, remaining: Math.max(0, health - damageDealt), defeat };
}

function resolveAfterPlay(world: World, play: AttackPlay): TransitionResult {
  const { battle } = world;
  const { damageDealt, defeat } = attackResult(battle, play);
  if (defeat) return resolveEnemyDefeat(world, defeat);

  return {
    state: resolveRetaliation({ ...world, battle: { ...battle, damageDealt } }),
    outcomes: [],
  };
}

function canAbsorbDamage(player: Player, requiredDamage: number): boolean {
  return player.hand.reduce((total, held) => total + damageDiscardValue(held), 0) >= requiredDamage;
}

function canAcceptDefeatForPlayer(world: World, player: Player, decision: Decision): boolean {
  if (!hasSoloJester(world)) return false;
  switch (decision.kind) {
    case 'await-turn-action':
      return !hasLegalCardPlay(player);
    case 'await-retaliation-action':
      return !canAbsorbDamage(player, decision.requiredDamage);
    case 'await-next-player-choice':
      return false;
  }
  return assertNever(decision);
}

export function canAcceptDefeat(state: Extract<GameState, { kind: 'active' }>): boolean {
  const player = state.world.players.find(
    (candidate) => candidate.id === state.world.currentPlayer,
  );
  if (!player) throw new Error('The current player is not in the game');
  return canAcceptDefeatForPlayer(state.world, player, state.decision);
}

function retaliationDamage(attack: number, shield: number) {
  return Math.max(0, attack - shield);
}

export function previewYield(
  battle: { enemyAttack: number; shield: number },
  hand: readonly Card[],
  soloJesterAvailable: boolean,
) {
  const incoming = retaliationDamage(battle.enemyAttack, battle.shield);
  const defense = hand.reduce((sum, card) => sum + damageDiscardValue(card), 0);
  const shortfall = Math.max(0, incoming - defense);
  return { incoming, defense, shortfall, fatal: shortfall > 0 && !soloJesterAvailable };
}

function resolveRetaliation(world: World): GameState {
  const requiredDamage = retaliationDamage(
    enemyAttack(world.battle.enemy),
    activeShield(world.battle),
  );
  if (requiredDamage === 0) {
    return enterTurn({ ...world, currentPlayer: nextPlayer(world) });
  }

  const player = world.players.find((candidate) => candidate.id === world.currentPlayer);
  if (!player) throw new Error('The current player is not in the game');
  if (!canAbsorbDamage(player, requiredDamage) && !hasSoloJester(world)) {
    return { kind: 'game-over', world, result: 'loss' };
  }

  return {
    kind: 'active',
    world,
    decision: { kind: 'await-retaliation-action', requiredDamage },
  };
}

type DefeatKind = 'overkill' | 'exact';

function resolveEnemyDefeat(world: World, defeatKind: DefeatKind): TransitionResult {
  const { battle, ...rest } = world;
  const discardedCards = battle.plays.flatMap(cardsInPlay);
  const destination = defeatKind === 'exact' ? 'tavern' : 'discard';
  const resolvedWorld = {
    ...rest,
    tavern: destination === 'tavern' ? [battle.enemy, ...world.tavern] : world.tavern,
    discard: [
      ...world.discard,
      ...(destination === 'discard' ? [battle.enemy] : []),
      ...discardedCards,
    ],
    castle: world.castle.slice(1),
  };
  const nextEnemy = world.castle[0];
  if (!nextEnemy && battle.enemy.rank !== 'king') {
    throw new Error('Unsupported game outcome: final enemy defeat');
  }
  const state: GameState = nextEnemy
    ? enterTurn({
        ...resolvedWorld,
        battle: {
          enemy: nextEnemy,
          damageDealt: 0,
          plays: [],
        },
      })
    : { kind: 'game-over', world: resolvedWorld, result: 'win' };
  return {
    state,
    outcomes: [{ kind: 'enemy-defeated', enemy: battle.enemy, destination, discardedCards }],
  };
}

function selectedCardsFromHand(hand: readonly Card[], cardIds: readonly string[]): Card[] {
  if (cardIds.length === 0 || new Set(cardIds).size !== cardIds.length) {
    throw new IllegalActionError("Select distinct cards from the current player's hand");
  }

  return cardIds.map((id) => {
    const card = hand.find((candidate) => candidate.id === id);
    if (!card) throw new IllegalActionError(`Card ${id} is not in the current player's hand`);
    return card;
  });
}

function attackValue(card: AttackCard | JesterCard): number {
  if (card.kind === 'jester') return 0;
  if (card.kind === 'animal') return 1;
  if (card.kind === 'royal') return royalCardValue(card);
  return card.rank;
}

function attackDamage(battle: PublicBattle, play: AttackPlay): number {
  const value = playAttackValue(play);
  return playSuits(play).has('clubs') && suitPowerActive(battle, 'clubs') ? value * 2 : value;
}

function suitPowerActive(battle: PublicBattle, suit: Suit): boolean {
  return suit !== battle.enemy.suit || immunityCancelled(battle);
}

function immunityCancelled(battle: PublicBattle): boolean {
  return battle.plays.some((play) => play.kind === 'jester');
}

function activeShield(battle: PublicBattle): number {
  if (!suitPowerActive(battle, 'spades')) return 0;
  return battle.plays.reduce((total, play) => {
    switch (play.kind) {
      case 'attack':
        return total + (playSuits(play).has('spades') ? playAttackValue(play) : 0);
      case 'jester':
        return total;
    }
    return assertNever(play);
  }, 0);
}

export function damageDiscardValue(card: Card): number {
  return attackValue(card);
}

function royalCardValue(card: RoyalCard): number {
  return ROYAL_RANK_DATA[card.rank].value;
}

function enemyAttack(enemy: RoyalCard): number {
  return ROYAL_RANK_DATA[enemy.rank].value;
}

function enemyHealth(enemy: RoyalCard): number {
  return ROYAL_RANK_DATA[enemy.rank].health;
}

type BattleState = Exclude<GameState, { kind: 'game-over'; result: 'win' }>;

export function battleStats(state: BattleState): Readonly<{
  enemyHealth: number;
  enemyAttack: number;
  shield: number;
  immunityCancelled: boolean;
}> {
  const { battle } = state.world;
  return {
    enemyHealth: enemyHealth(battle.enemy),
    enemyAttack: enemyAttack(battle.enemy),
    shield: activeShield(battle),
    immunityCancelled: immunityCancelled(battle),
  };
}

function nextPlayer(world: World): string {
  const index = world.players.findIndex((player) => player.id === world.currentPlayer);
  const next = world.players[(index + 1) % world.players.length];
  if (!next) throw new Error('There must be a next player');
  return next.id;
}

function assertNever(value: never): never {
  throw new Error(`Unsupported decision: ${JSON.stringify(value)}`);
}

const ROYAL_RANK_DATA = {
  jack: { value: 10, health: 20 },
  queen: { value: 15, health: 30 },
  king: { value: 20, health: 40 },
} as const satisfies Record<EnemyRank, { readonly value: number; readonly health: number }>;
