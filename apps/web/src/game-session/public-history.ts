import type { BattleView, Card, GameEvent, GameView, RoyalCard } from '@regicide/protocol';

import { visibleSync, type LiveState } from './live-sync.ts';

type Entry = {
  cards: readonly Card[];
  actor?: string | undefined;
  revision?: number;
  discarded?: readonly Card[];
  health?: string | undefined;
  details: string[];
};

type Battle = {
  enemy: RoyalCard;
  opening?: string | undefined;
  entries: Entry[];
};

export type PublicHistory = {
  battles: Battle[];
  partial: boolean;
  lastEventId: number;
  currentUnavailable?: boolean;
};

function snapshot(battle: BattleView): Battle {
  return {
    enemy: battle.enemy,
    opening: battle.plays.length
      ? undefined
      : `${battle.enemyHealth} health · ${battle.enemyAttack} attack`,
    entries: battle.plays.map((play) => ({
      cards: play.kind === 'attack' ? play.cards : [play.card],
      details: [],
    })),
  };
}

export function initialHistory(view: GameView, revision = -1): PublicHistory {
  return {
    battles: 'battle' in view ? [snapshot(view.battle)] : [],
    partial: revision > 0 || view.status === 'game-over' || view.battle.plays.length > 0,
    lastEventId: 0,
  };
}

// One committed action per revision. Only adjacent views can establish deltas.
export function recordHistory(
  history: PublicHistory,
  previous: GameView,
  live: LiveState,
  update: { view: GameView; revision: number; events: readonly GameEvent[] },
): PublicHistory {
  const { view } = update;
  const { revision } = live;
  const adjacent = visibleSync(live) !== 'connecting' && update.revision === revision + 1;
  let partial = history.partial || (!adjacent && update.revision > 0);
  let lastEventId = history.lastEventId;
  const events = update.events.filter((event) => {
    if (event.id <= lastEventId) {
      return false;
    }
    if (event.id !== lastEventId + 1) {
      partial = true;
    }
    lastEventId = event.id;
    return true;
  });
  const before = adjacent && 'battle' in previous ? previous.battle : undefined;
  const after = 'battle' in view ? view.battle : undefined;
  const defeat = events.find((event) => event.type === 'enemyDefeated');
  const enemy = defeat?.enemy ?? after?.enemy;
  const battles = history.battles.slice();
  if (!enemy) {
    return { battles, partial: true, lastEventId, currentUnavailable: true };
  }

  const latest = battles.at(-1);
  if (after && !defeat && latest?.enemy.id !== enemy.id) {
    partial = true;
  }
  const battle: Battle =
    latest?.enemy.id === enemy.id
      ? { ...latest, entries: latest.entries.slice() }
      : { enemy, entries: [] };
  if (latest?.enemy.id === enemy.id) {
    battles.pop();
  }
  const play = events.find((event) => event.type === 'cardsPlayed');
  const discard = events.find((event) => event.type === 'cardsDiscardedForDamage');

  // A reconnect snapshot can contain additional public plays but no attribution.
  if (after && !defeat) {
    const known = battle.entries.filter((entry) => entry.cards.length).length;
    const missing = after.plays.length - known - (play ? 1 : 0);
    if (missing > 0) {
      partial = true;
      battle.entries.push(...snapshot(after).entries.slice(known, known + missing));
    }
  }
  if (play || defeat) {
    const details: string[] = [];
    for (const event of events) {
      if (event.type === 'heartsRecovered') {
        details.push(`Returned ${event.recoveredCount} to the Tavern.`);
      }
      if (event.type === 'diamondCardsDrawn') {
        details.push(`Drew ${event.recipientIds.length} for the party.`);
      }
    }
    if (before && after && !defeat) {
      if (after.shield > before.shield) {
        details.push(`Added ${after.shield - before.shield} shield.`);
      }
      if (!before.immunityCancelled && after.immunityCancelled) {
        details.push('Cancelled immunity.');
      }
    }
    if (defeat) {
      details.push(
        defeat.destination === 'tavern'
          ? 'Recruited to the Tavern.'
          : 'Enemy defeated and discarded.',
      );
    }
    battle.entries.push({
      revision: update.revision,
      actor: play?.playerId ?? defeat?.playerId,
      cards: play?.cards ?? [],
      health:
        before && before.enemy.id === enemy.id
          ? `${before.enemyHealth - before.damageDealt} → ${after && !defeat ? after.enemyHealth - after.damageDealt : 0}`
          : undefined,
      details,
    });
  }
  if (discard) {
    const last = battle.entries.at(-1);
    if (adjacent && last?.actor === discard.playerId && last.revision === revision) {
      battle.entries[battle.entries.length - 1] = { ...last, discarded: discard.cards };
    } else {
      battle.entries.push({
        actor: discard.playerId,
        cards: [],
        discarded: discard.cards,
        details: [],
      });
    }
  }
  battles.push(battle);
  if (after && defeat) {
    battles.push(snapshot(after));
  }
  return { battles, partial, lastEventId };
}
