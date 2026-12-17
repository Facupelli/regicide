# Zonda

An unofficial web adaptation of Regicide, a cooperative card game for 1–4 players.

**[Play Zonda](https://p01--regicide--kg8qpkjrb69v.code.run/)** · [Read the rules](docs/regicide-rules.md)

<img src="docs/images/coop-attack-preview.png" alt="Co-op attack preview: the selected 10 of Diamonds would deal 10 damage and draw three cards" width="320"> <img src="docs/images/coop-defense.png" alt="The 10 of Diamonds on the table after the attack, with the Jack of Hearts at 10 health and a 10-damage counterattack to defend against" width="320">

*A two-player game against the Jack of Hearts: previewing an attack, then defending against the counterattack.*

## About

In Regicide, you play cards from your hand to defeat twelve Jacks, Queens, and Kings. Each suit has a different power, and every enemy that survives your attack hits back. Winning means making the most of your hand without leaving yourself or your teammates short on cards.

I built Zonda to explore how a tabletop game translates to an online table: how to keep players in sync, let AI teammates play by the same rules, and use card movement to show what just happened. The deck and scenery draw on the landscapes, wildlife, and cultural heritage of the Argentine Andes, especially San Juan, Argentina.

## Features

- **Solo and online co-op.** Start a solo game or host a lobby for up to four players and share its invite link.
- **Optional AI teammates.** Fill co-op seats with language models selected by the host through OpenRouter.
- **Interactive table.** Select and inspect cards, preview attacks before committing, and review public plays in the battle history.
- **Card animations.** Follow cards as they move between hands, piles, and the table, or use the reduced-motion setting.
- **Live updates and reconnection.** See moves as they happen, reconnect after a dropped connection, or refresh the same tab to reclaim your seat while the server session still exists.

## Technical overview

| Workspace | Responsibility |
| --- | --- |
| `apps/web` | React and TypeScript client, built with Vite and styled with Tailwind CSS. Uses Motion for card animation. |
| `apps/server` | Hono on Node.js, with HTTP endpoints, WebSocket updates, in-memory sessions, and AI coordination. |
| `packages/game-engine` | Framework-independent TypeScript rules, move validation, and state transitions. |
| `packages/protocol` | Shared client/server contracts and Valibot schemas. |

**The server owns the game.** Clients submit intentions over authenticated HTTP. The server validates them through the engine, then broadcasts revisioned, player-specific views over WebSockets. You get your own hand and your teammates’ hand sizes, not their cards or the deck order. Games live in memory, so a server restart ends active sessions.

**Animation follows the rules, not the other way around.** The client sequences card movement from accepted game events and snapshots. On reconnect, it receives the latest view rather than replaying missed events; the battle history can be incomplete after a gap.

**AI proposes moves; the engine decides what’s legal.** OpenRouter models receive the acting teammate’s view and return a structured command. The server checks that the decision is still current and submits it through the same command path used by human players.

## Getting started

Use **Node.js 24** and **pnpm 11.28.4**. From the repository root:

```bash
pnpm install
pnpm dev
```

Open [localhost:3001](http://localhost:3001). Vite proxies API and WebSocket traffic to the Hono server at [localhost:3000](http://localhost:3000). No environment variables or API keys are required for solo play or human multiplayer. The server’s `PORT` defaults to `3000`; keep that default for the development proxy.

To use AI teammates, open **AI Settings**, save your own OpenRouter API key, and enable the models you want before creating a co-op lobby. Then add AI teammates from the lobby. Provider requests can incur charges; the in-game request budget counts requests, not dollars.

## Development

| Task | Command |
| --- | --- |
| Format check, lint, and type check | `pnpm check` |
| Lint only | `pnpm lint` |
| Type check only | `pnpm typecheck` |
| Game-engine tests | `pnpm --filter @regicide/game-engine test` |
| Game CLI tests | `pnpm --filter @regicide/game-cli test` |
| HTTP contract checks (requires [Hurl](https://hurl.dev/) and a running server) | `pnpm verify:http` |
| Build and serve locally | `pnpm --filter web build && pnpm --filter server build && pnpm --filter server start` |

The production server serves the built frontend on port `3000` by default. Stop the development server before starting it locally. For repeatable gameplay checks, see the [playable scenarios](docs/zonda/scenarios.md).

## Credits

Zonda is an unofficial, fan-made web implementation of [Regicide](https://www.regicidegame.com/).

- **Original game design:** Paul Abrahams, Luke Badger, and Andy Richdale
- **Original publisher:** Badgers From Mars
- **Original Regicide illustrations:** Sketchgoblin
- **Zonda design and development:** Facundo Pellicer

Zonda has a separate visual identity inspired by the Argentine Andes and does not use the original Regicide illustrations. This project is independent and is not affiliated with or endorsed by Badgers From Mars.
