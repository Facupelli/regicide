# Zonda implementation plan

Read [the session instructions](README.md) first. This is the approved scope, not a completion log. See [progress](progress.md) for current status and [decisions](decisions.md) for constraints and known gaps.

Steps run in order. Each depends on the preceding step. Keep the app usable between steps. Steps 02-09 implement the approved UI first. Steps 10-13 change UX. Do not add tests or verification infrastructure.

Paths below are repo-root relative. Web source shorthand is relative to `apps/web/src/`. Reference names such as **Board** mean `../zonda/previews/Zonda-board.png`. Read the matching sections of the original design, interaction and QA documents for each step.

## Visual comparison procedure

For every visual step, compare the affected surfaces at 390 x 844 and desktop, plus the relevant edge sizes below. Do not defer all comparison to Step 09.

1. Open the original PNG. Identify the UI frame and landmarks: header, card edges, baselines, panel bounds, action row and bottom inset.
2. Reach a comparable real state with the existing application. Wait for fonts and images to load, reduce motion and capture settled UI at a known viewport and pixel ratio.
3. Crop away reference labels, margins and device masks. Normalize the 2x reference and browser capture to the same CSS pixel dimensions. Compare side by side or overlay them. Distinguish different live content from geometry, typography, color, spacing and alignment defects.
4. Correct discrepancies in the owning component. Recapture and record evidence paths, viewport, state, remaining differences and any blocked comparison. Never place reference art over the live UI.

| Viewport | What to check |
| --- | --- |
| 320 x 568, 360 x 740 | Eight exposed solo indices, counts, reachable buttons and sheet dismissal, no page-width overflow |
| 390 x 844 | All 17 mobile examples across the two phases; raised cards and two-row battlefield in particular |
| 430 x 932, tablet | Safe areas, keyboard, long names, thumb reach, column cap |
| 1366 x 768, 1440 x 900 | Single centered column, no side rails, keyboard and pointer; compare Desktop at 1440 x 900 |
| Landscape, 200% zoom | Reachable content, visible focus, scrollable dialogs and accessible footers |

## Phase A - Foundation

### 01 - Lightweight baseline

**Only:** Confirm branch, HEAD and working tree, confirm `../zonda/START-HERE.md` and the runtime assets are available, and run `pnpm check` once. Record the result and any pre-existing failures in [progress](progress.md).

**Done when:** The starting point and check result are recorded. No application changes, baseline screenshot collection, gameplay walkthrough, new tests, fixtures or tooling. Leave browser work and builds for the relevant steps.

### 02 - Theme, shell and shared controls

**Read:** Design and runtime CSS; Home, Controls, Desktop. Inspect `index.css`, `main.tsx`, `App.tsx`, `ui/Button.tsx`, `apps/web/index.html` and `apps/web/vite.config.ts`.

- Integrate only needed runtime files from `../zonda/assets/`. Include WOFF2 fonts and both licenses, scene images and icons. Adapt tokens to existing Tailwind/Vite conventions. Leave card integration to 03.
- Establish Zilla Slab Bold headings, IBM Plex Sans UI, paper, ink, orange and mint colors, surfaces, focus styles and common controls. Provide shared dialog/sheet behavior where genuinely reused.
- Use one centered column capped at 480px, dynamic viewport height, safe areas and scroll fallback. Keep the app functional during migration. Use Zonda as the display name and Regicide as the subtitle.

**Verify:** `pnpm check`, `pnpm --filter web build`. Inspect rendered typography, controls and focus on existing screens. Check asset resolution, licenses and the production bundle for unwanted design sources. Compare shared elements, not unfinished screens.

### 03 - Card rendering

**Read:** Design card mapping and `../zonda/assets/deck.json`; Board and Reference. Inspect `game/cards/`, `game/table/ResourceArea.tsx`, `game/presentation/` and `packages/protocol/src/cards.ts`.

- Map protocol cards to the approved exports at the view boundary. Preserve unique card IDs. Use the chosen Seer Jester and Cordillera back. Keep 2:3 art, transparent corners and existing face indices.
- Support full art, compact paper battlefield indices, stacked backs, accessible labels and selection styling. Never derive a hidden image URL, DOM attribute or accessible label from a hidden rank.

**Verify:** `pnpm check`, `pnpm --filter web build`. Manually reconcile all 52 fronts plus Jester and back against the manifest and built assets. Inspect 10s, all suits, illustrated ranks, zero counts and animation rendering in reachable states. Check production base-path handling.

## Phase B - Approved UI on existing flows

### 04 - Home, invitations and AI settings

**Read:** Home; entry and room contract. Inspect `App.tsx`, `entry/`, `profile/` and `game-session/saved-session.ts`.

- Match the landscape, sun, wordmark, subtitle, form, action order and footer. Keep text live. Give invitation entry its focused form and preserve the invite through validation.
- Restyle AI settings, loading, validation, error, retry, restore and session replacement surfaces. Preserve credentials and actual session behavior. Do not add decorative controls that do nothing.

**Verify:** `pnpm check`. In the browser check solo and co-op entry, invalid nickname and invite, successful invitation, restore and replacement warning, and AI settings without paid requests. Compare both Home frames, including short screens and the mobile keyboard.

### 05 - Lobby

**Read:** Lobby; room contract. Inspect `lobby/LobbyScreen.tsx`, `agents/AgentControls.tsx`, `game-session/` and `packages/protocol/src/lobby-view.ts`.

- Match the cropped scene, four seat positions, host/viewer labels, distinct colors, counts, open seats and bottom-aligned host or guest controls.
- Preserve real capacity and permissions, clipboard fallback, native share availability, AI add/remove and settings, budget and key warnings. Do not infer host changes from connection state.

**Verify:** `pnpm check`. Use separate host and guest sessions. Check 2-4 seats, long names, open/full lobby, copy/share fallback, failed join, refresh, disconnect and start permissions. Compare host and guest frames. Avoid starting a billable AI game.

### 06 - Table, enemy and battlefield

**Read:** Board and Desktop. Inspect `game/table/{GameTable,PlayerArea,ResourceArea,EnemyArea,BattleArea}.tsx`, `game/presentation/` and `packages/protocol/src/game-view.ts`.

- Build the charcoal radial table without terrain. Arrange up to three teammates in seat order, active ring, menu, solo Jesters, three labeled deck stacks, tilted enemy, health, base attack, shield and immunity.
- Render every current play oldest first, including single Jesters. Keep groups intact. Reserve space for one large row or two compact rows. Scroll extreme overflow within the battlefield with the newest play visible.
- Keep existing decisions and actions reachable during the transition. Preserve animation anchors and authoritative pile counts.

**Verify:** `pnpm check`. Compare both Board frames and Desktop. Check zero piles, solo and multiplayer strips, long names, one-to-two-row transition, seven plays totaling 12 cards and overflow where reachable. Controls must not jump as rows wrap.

### 07 - Hand and turn surfaces

**Read:** Turn and Board. Inspect `game/PlayingScreen.tsx`, `game/table/{PlayerHand,DecisionArea}.tsx`, `game/interaction/selection.ts` and presentation timelines.

- Fit five through eight cards with readable exposed corners, slight rotation, mint outline, pressed state and selected lift. Compress gaps before scaling on short screens.
- Match attack, defense and waiting hierarchy, coverage, totals, decision columns and stable bottom actions. Preserve pending, rejected, disconnected, AI pause/retry, solo Jester and defeat paths.
- Use available real values only. Leave new planning and projections to 10-11. Existing animations must settle into the redesigned layout without obscuring input.

**Verify:** `pnpm check`. Compare all three Turn frames. Check 8/7/6/5 initial cards for solo/2/3/4 players, selected overlap, keyboard focus, legal play, defense, waiting and reconnect. Verify actions remain reachable at 320 x 568 and zoom.

### 08 - Overlay, decision and results presentation

**Read:** Reference, Controls, Decisions and Results. Inspect `game/PlayingScreen.tsx`, `game/table/`, `ui/`, `App.tsx` and game-over view variants.

- Style dimmed sheets, handles, dialogs, player choices, warning hierarchy, settings, history and inspection content. Match victory/defeat scenes, live text, progress and participant/rank layouts.
- Wire existing flows only. Keep new behavior for 10-13. Do not ship mock content, dead buttons, hidden debug routes or fake rematches. If an overlay needs data or a trigger not yet available, defer its live comparison to its owning UX step and record it.

**Verify:** `pnpm check`. Compare reachable screens in both modes, dialog bounds, dismissal, focus and scrolling. Preserve working exits. List deferred frames by name, reason and follow-up step.

### 09 - Visual checkpoint before UX

**Read:** All nine boards and the viewport matrix. Review evidence from 02-08 and inspect the source of any discrepancy.

- Account for Home (2), Lobby (2), Board (2), Turn (3), Decisions (2), Reference (2), Controls (2), Results (2), and Desktop (1).
- Correct visual defects across implemented flows. Check the complete viewport matrix, fonts, artwork cropping, rhythm, counts, hand fan, battlefield grouping, disabled states and modal footers.

**Gate:** Run `pnpm check` and `pnpm --filter web build`. Record comparison results and paths per frame. Only explicitly identified UX-dependent states may be deferred to 10-13. Missing browser access or unresolved layout failures are not a pass. Stop before UX.

## Phase C - UX refinements

### 10 - Private planning and selection reconciliation

**Read:** Turn, especially the written Wait override. Inspect `game/PlayingScreen.tsx`, `game/interaction/selection.ts`, `game/table/PlayerHand.tsx`, `game-session/session-state.ts` and `game-session/useGameSession.ts`.

- Keep selections local by card ID. Intersect with the current hand on updates and re-evaluate validity. Preserve compatible choices from waiting to attack. Clear incompatible defense choices, successful submissions and room/match changes.
- Keep private planning independent from command permission. No waiting Play action, broadcasts, analytics or automatic submissions. Reconcile rejected and late updates without allowing duplicate commands.

**Verify:** `pnpm check`. In two clients select and deselect while waiting, observe network silence for those actions and no peer change, change hand/enemy, transfer turn and verify explicit submission only. Check rejection, stale choices and reconnect. Recapture Wait.

### 11 - Accurate forecasts and safe decisions

**Read:** Turn, Decisions, Controls and QA examples. Inspect `game/interaction/selection.ts`, `game/table/DecisionArea.tsx`, `packages/game-engine/src/{index,game-engine}.ts` and the canonical rules. Read engine guidance before engine edits.

- Reuse or expose pure shared calculations without changing transitions. Account for immunity, cancellation, shields, recovery, draw capacity, hand limits, exact recruitment and overkill. Suppress guesses about unknown outcomes.
- Show invalid reasons, defense totals and Clear. Preserve zero damage, no-defense, solo Jester and accept-defeat paths. Confirm eligible multiplayer targets by name, including self when allowed. A dismissed required decision must reopen.
- Require explicit confirmation for legal yields. Show actual damage and shortfall. Prioritize Cancel yield only as specified for guaranteed loss after considering recovery. Dismissal never commits. Invalidate stale prompts and recheck before sending.

**Verify:** `pnpm check`, `pnpm --filter @regicide/game-engine test` using existing tests. Exercise the QA Queen of Clubs example (23/30, attack 15, shield 7, 6 of Hearts gives 17 health, 8 incoming and up to six recovered), capped effects, exact/overkill, two fours covering eight, rapid taps, both Jester modes, normal yield, fatal 15 against 14, possible rescue and stale prompts. Compare updated Turn, Decisions and Controls.

### 12 - Inspection, rules, preferences and accessibility

**Read:** Reference and Controls. Inspect `game/cards/`, `game/table/`, `game/presentation/`, `entry/`, shared dialogs and `docs/regicide-rules.md`.

- Support long press and context menu without toggling on release, keyboard and visible alternatives. Show full art, rank, companion and suit effect. Keep ordinary taps for selection.
- Provide How to play, local preview and reduced-motion settings, OS motion preference, and only working audio functionality. Keep legality, totals and safety warnings with previews off.
- Contain and restore focus, support Escape and touch dismissal, announce turn changes without moving focus. Keep confirmed-event animation nonblocking and skip stale sequences.

**Verify:** `pnpm check`. Compare inspection and settings. Exercise touch, mouse, keyboard, accessible names, pressed states, disabled reasons, focus return, storage across reload, motion preferences, zoom and turn changes during dialogs. Aim for 44px targets with alternatives for overlaps.

### 13 - Public history, outcomes and continuity

**Read:** Reference, Results and room contract. Inspect `game-session/`, `game/presentation/`, `App.tsx`, `packages/protocol/src/{game-event,game-updated,game-view}.ts` and existing server game routes.

- Present current enemy and full game, latest first, grouping only known public events with actors, effects, discards and transitions. Deduplicate authoritative updates, handle revision gaps and mark partial history. Preserve the final battle when observed. Never reconstruct missing events from counts.
- Derive 12 progress markers and factual outcome details. Show only awarded solo ranks and avoid blame. Start a fresh solo game; retain Back to home. Verify whether the existing room contract supports independent return without resetting other clients. Otherwise retain working exits and document the gap.
- Keep any proposed protocol extension separate and subject to approval. Do not use server changes to bypass snapshot limitations without agreement.

**Verify:** `pnpm check`. Check duplicate/late updates, next enemy, reconnect, history during turn change, both outcomes in both modes, solo restart and clean exit. With two clients verify one leaving results cannot reset the other. Compare History and Results and close remaining UX-dependent comparisons.

## Phase D - Acceptance

### 14A - Viewport management and adaptive layout

Bound the safe-area-aware dynamic shell, keep the desktop column, and make the battlefield absorb spare height. Keep metrics and horizontal effects above a stable hand and actions. Preserve grouped plays, latest-play visibility, accessible internal overflow, keyboard access and the existing artwork across screens. Owner limited the first browser pass to 320 x 568 and 1440 x 900. Wait for approval before testing additional sizes.

### 14B - Final verification and polish

Use all of `../zonda/docs/qa.md` and the full visual matrix. Revisit every deferred comparison, record each outcome, and fix in-scope defects. Recheck affected flows after fixes. Do not add tests or introduce new features.

Run existing commands from the repository root:

```sh
pnpm check
pnpm --filter @regicide/game-engine test
pnpm --filter web build
pnpm --filter server build
pnpm verify:http
```

Follow the verification skill's service requirements. Review built asset loading, console errors, privacy, keyboard and touch, all modes, recovery and AI controls with existing safe mocks only. Report changed files, comparison evidence, checks and results, pre-existing failures, remaining differences, unverified scenarios and any server or deployment requirements. Do not deploy.
