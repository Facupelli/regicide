# Playable local scenarios

Use the normal `pnpm dev` services on localhost:3000 and localhost:3001. A server started before the dev entry point changed needs an owner restart. A production server will not serve these commands.

```sh
pnpm game scenarios
pnpm game scenario queen-clubs
```

Open the printed private link in a fresh tab. For an agent, run `bin/browser pages` first, then `bin/browser newpage "<seat link>"` for each seat you need. If `newpage` reports `No page is currently selected`, run `bin/browser pages` and `bin/browser selectpage <new-id>` before retrying. The tab may already be at the table and the link consumed. Keep links out of shared logs and handoffs. Each link works once for ten minutes. Each tab uses normal session recovery after that. Refresh resumes the current game; rerun the command for a fresh deal. This does not replace the CLI's standalone `pnpm game new` session.

Alba acts first. Each other link opens another player's perspective in the same game, except the second Alba link for `stale-decision`. Only open the seats you need. All moves after opening are yours. No agents or AI services are involved.

## Step 11 - Decisions

| Position | Starting point |
| --- | --- |
| `queen-clubs`, `immunity` | Queen at 23/30, attack 15, shield 7, six discards. Select 6 of Hearts or 8 of Clubs. |
| `capped-recovery`, `capped-draw` | Two discards for 6 of Hearts, or a full hand with 8 of Diamonds. |
| `immunity-cancelled` | Jester on table, 6 of Clubs against Jack of Clubs. |
| `exact-kill`, `overkill` | Same Jack. Play 10 of Clubs alone or paired with Ace of Clubs. |
| `defend-eight`, `zero-damage` | Defense with two fours for eight, or a fully shielded solo decision. |
| `no-defense`, `solo-jester` | 14 against 15 with two or one solo Jester uses left. Choose rescue or accept defeat. Solo cannot legally yield, so this is a defense decision, not a rescue yield. |
| `coop-jester` | Three seats. Play the Jester to open the required choice. |
| `normal-yield`, `fatal-yield` | Co-op turn with sufficient defense or 14 against 15. |
| `stale-decision` | Open both Alba links. Leave Yield open in one, act from the other. |

## Step 12 - Interaction

| Position | Starting point |
| --- | --- |
| `full-hand`, `inspection` | Eight cards with all four companions, or a mixed hand including recruited royals. |
| `waiting`, `turn-change`, `presentation` | Open Bruno's tab for private selection or a dialog. Alba can play 10 of Diamonds and defend to pass the turn, or play 10 of Clubs to change enemy. |

Use the actual device or browser for gestures, zoom, focus, motion and storage. Scenarios do not emulate those inputs.

## Step 13 - History and results

| Position | Starting point |
| --- | --- |
| `battle-history`, `reconnect`, `battle-overflow` | Seven groups with twelve cards, or ten groups. Refresh to reconnect. |
| `next-enemy` | Two seats, 10 of Clubs recruits the Jack. |
| `solo-victory`, `solo-silver`, `solo-bronze`, `coop-victory` | Last King at 20 health. Play 10 of Clubs to finish. Solo starts with zero, one or two Jesters used. |
| `solo-defeat`, `coop-defeat` | Play 2 of Hearts in solo, or confirm the fatal yield in co-op. |

These are constructed positions using an engine deal, not records of entire matches. Prior plays are snapshot data without actors. Open the relevant tabs **before** acting to observe attributed history, transitions and the final battle. The loader does not fabricate events or simulate duplicate, late or missing network deliveries.

## Step 15 - Turn feedback

`turn-outcomes`: Jack of Clubs at 10/20, shield 10 and nine discards. In the first seat compare no selection, A♥ + 3♦, 10♠ alone and 10♠ + A♥ without submitting. Two earlier spade plays leave 10♠ available in hand.

## Adding a position

Edit `tools/game-cli/src/scenarios.ts`. Each `hands` entry defines one seat. Card codes are rank plus suit initial (`6h`, `10c`, `as`), royal IDs (`jack-spades`) or `j1`/`j2` when available. `plays` lists groups oldest first. `attack` resolves one card from the first hand through the engine to enter a decision. The catalog uses the first Jack, first Queen or last King of the specified suit. Cards are taken once from a seeded deck. The remaining cards form discard and Tavern. Session IDs, credentials and links are always fresh.
