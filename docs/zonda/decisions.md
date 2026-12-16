# Zonda decisions and constraints

Read [the plan](implementation-plan.md) for execution order. Record durable decisions here, not transient check output. Distinguish verified behavior from source inspection.

## Approved scope - Step 00

- Redesign the existing product in place. Zonda is the display identity; Regicide remains the subtitle. Keep internal identifiers, routes, supported modes, game mechanics, multiplayer behavior and session recovery.
- Implement UI before UX, with a visual gate between them. Work one step per fresh session. Step 01 is a short source and check baseline, not a tooling project.
- **Owner constraint: no new tests.** Run the existing checks and tests and manually verify affected flows. Do not create fixtures, test cases, screenshot automation or a new harness. Report unavailable coverage honestly.
- Keep React, Vite, Tailwind and pnpm. Reuse `App.tsx` for composition, `game-session` for identity, transport and revision coordination, `game/presentation` for animation lifecycle, and screens for local interaction state. Keep game-specific code out of shared `ui`.
- The server remains authoritative. Do not duplicate engine rules in the client. Use player-specific views and existing intentions. No data from hidden cards in markup, accessibility labels, URLs, analytics or logs.
- Ship only approved runtime exports and font licenses. Exclude gallery, presentation boards, editable sources, original sheets, rejected variants and `*:Zone.Identifier` files. No hardcoded reference states. No deployment or paid AI use.

## Source observations at `aeb8540`

These are planning findings, not runtime verification. Recheck them in the owning step.

| Area | Observation and implementation consequence | Step |
| --- | --- | --- |
| Entry | `App.tsx` reads `?join=`, handles restore and conflicting saved sessions, and opens profile settings. Preserve invite and identity across validation and retry. `EntryScreen.tsx` has no How to play action yet. | 04, 12 |
| Lobby | `LobbyScreen.tsx` already checks host identity, uses clipboard and conditional native sharing, and warns about AI charges. Preserve real permission checks; do not assume host migration. | 05 |
| Selection | `PlayingScreen.tsx` keys local selection to `viewVersion`. A new view currently discards selections. Preserve compatible private planning across revisions without relaxing submission permissions. | 10 |
| Previews | `game/interaction/selection.ts` uses engine `validateCardPlay` and `damageDiscardValue`. `battleStats` is exported, but no complete attack preview helper was found. Prefer shared pure calculations using public inputs, not simulated hidden state. | 11 |
| History | `game-updated` carries a revision, view and events. Reconnect is snapshot-based. `battle.plays` lists cards without actor attribution. A winning view lacks `battle`. Preserve observed public facts independently of animation playback and label gaps. | 13 |
| Restart | `App.tsx` currently passes `session.returnHome` for both new game and return home. No same-room rematch contract was found. Verify actual lifecycle before exposing any return-to-lobby action. | 13 |
| Sound | No sound files were found in the repo or supplied runtime packet. Recheck for an existing working sound implementation. If absent, omit the inert toggle and report the design difference. | 12 |

## Step 02 - Single-column migration

The owner approved closing Step 02 without live browser comparisons. This exception applies only to Step 02 and does not waive the Step 09 visual checkpoint.

- `apps/web/src/index.css` clears Tailwind viewport breakpoints so a large browser window cannot activate legacy side rails or expanded hands inside the 480px shell. Use available column space for sizing. Remove obsolete responsive classes as the owning screens migrate; revisit the reset once the legacy layouts are gone.
- `apps/web/public/zonda/` holds only approved exports and licenses. For future JS asset references prefix `zonda/` with `import.meta.env.BASE_URL`; Vite handles CSS URLs.

## Step 11 - Verification exception

The owner approved closing Step 11 without the remaining scenarios listed in [progress](progress.md). They remain unverified, not passed. A deterministic way to reach those states is a future follow-up, not a prerequisite for Step 12 or a change to the no-new-tests policy.

## Step 12 - Local controls

- Keep Players reachable from Game settings. Inspect hand provides separate targets for overlapping cards without changing selection. No working audio was found, so omit Sound effects per the interaction contract.
- `zonda.previews` and `zonda.reducedMotion` are local preferences, with session-only fallback when storage is unavailable. OS reduced motion takes precedence over the local switch; skipping presentation never skips a confirmed view update.

## Step 12 - Verification exception

The owner approved closing Step 12 without the remaining manual checks listed in [progress](progress.md). They remain unverified, not passed, and do not block Step 13.

## Step 13 - Match continuity

- Keep public history in the web session reducer, not the animation queue or persistent storage. The server sends per-action events with increasing IDs but reconnect supplies a snapshot, not a replay. Show partial history and unattributed snapshot plays rather than guessing. Winning snapshots alone lack the final battle.
- `apps/server/src/games/routes.ts` has no independent return-to-lobby or rematch route. Keep co-op Back to home local. A future party-preserving return needs an approved contract that keeps the previous result readable independently of the next match. Solo reuses the existing create/start flow with the same nickname.

## Manual scenario setup - owner-approved exception

The owner approved reusable local starting positions and development-only server integration for Steps 11-13. This supersedes the Step 00 fixture restriction only for [manual scenario setup](scenarios.md). No new tests, scripted playthroughs, fabricated history or production shortcuts. The game engine and production protocol remain unchanged.

## Step 14 split - owner approved

Proceed with adaptive layout (14A) before final acceptance (14B), carrying forward Step 13 verification gaps, not waiving them. First browser pass only at 320 x 568 and 1440 x 900. Stand by for other sizes. The grid owns remaining height; only the battlefield measures its content box for grouped card packing. Preserve internal scrolling at readability limits rather than scaling the interface.

## Step 15 - Owner-approved turn refinements

`../zonda-step-15/STEP-15.md` and its four frames supersede the original attack panel and boss metrics. Keep actual boss information when previews are off. The primary action owns the attack selection count. No new guidance or preferences. The approved four viewport checks apply to this refinement, not the full outstanding acceptance matrix.

## Recording later decisions

Append the step number, context, decision, rationale, affected files or contracts, and any owner approval or follow-up. Do not silently rewrite an approved constraint. Keep routine evidence in [progress](progress.md).
