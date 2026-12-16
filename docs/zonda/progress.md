# Zonda progress

**Step 15 complete. Next: await owner direction on remaining Step 14 acceptance and Step 13 verification gaps.** Read [start here](README.md), then [the plan](implementation-plan.md) and [decisions](decisions.md). No previous chat is needed.

Update this pointer and the table at the end of each session. A blocked or partially verified step stays open. Never mark an unobserved behavior as verified.

| Step | Scope | Status |
| --- | --- | --- |
| 00 | Approved roadmap and fresh-session handoff | Complete |
| 01 | Lightweight baseline | Complete |
| 02 | Theme, shell and shared controls | Complete |
| 03 | Card rendering | Complete |
| 04 | Home, invitations and AI settings | Complete |
| 05 | Lobby | Complete |
| 06 | Table, enemy and battlefield | Complete |
| 07 | Hand and turn surfaces | Complete |
| 08 | Overlay, decision and results presentation | Complete |
| 09 | Visual checkpoint before UX | Complete |
| 10 | Private planning and selection reconciliation | Complete |
| 11 | Accurate forecasts and safe decisions | Complete |
| 12 | Inspection, rules, preferences and accessibility | Complete |
| 13 | Public history, outcomes and continuity | In progress |
| 14A | Viewport management and adaptive layout | Implemented, two-size pass only |
| 14B | Final verification and polish | Pending |

## Session log

### 00 - Planning and documentation

- Starting point: `main` at `aeb8540`, clean working tree before creating the handoff.
- Reviewed `../zonda/START-HERE.md`, all three specifications, nine PNG boards, CSS, deck mapping and existing application boundaries. Findings are in [decisions](decisions.md).
- Created `docs/zonda/{README,implementation-plan,progress,decisions}.md`. No application changes or tests added. Application checks, builds and runtime comparisons have not yet run.
- Next action: record the checkout, confirm the external packet and run `pnpm check` once. Nothing else is required for 01.

### 01 - Lightweight baseline | Complete

- Started on `main` at `0ba7218`, one commit ahead of `origin/main`, with a clean working tree.
- Confirmed `../zonda/START-HERE.md` and runtime assets under `../zonda/assets/`: `zonda.css`, `deck.json`, 54 cards, 5 files in `fonts/`, 4 icons and 3 scenes.
- Ran `pnpm check` once. Formatting, lint and type checks passed with no baseline failures. Only this handoff changed.
- Next: read `apps/web/AGENTS.md` and open the Step 02 reference PNGs before implementing the theme, shell and shared controls.

### 02 - Theme, shell and shared controls | Complete

- Started clean on `main` at `30c0083` after committing Step 01 as requested.
- `apps/web/index.html`, `src/index.css`, `src/ui/Button.tsx` and `src/entry/Wordmark.tsx`: identity, fonts, tokens, focus, buttons, centered 480px shell and safe-area-adjusted dynamic minimum height. Applied to entry, invitation, lobby, AI settings, PlayingScreen and GameTable. No shared dialog consumers yet.
- `apps/web/public/zonda/`: three WOFF2s, both OFLs, four icons and three scenes. No cards. `pnpm check` and `pnpm --filter web build` passed. Compared exports byte-for-byte to the packet and build output. Built CSS references all three fonts; no unwanted design sources in `dist`.
- NOT VERIFIED: `bin/browser pages` worked, but opening `http://localhost:3001` returned `ERR_CONNECTION_REFUSED`. Both local ports were unreachable. Stopped the browser session. Reviewed Home, Controls and Desktop references; no live comparisons or captures yet.
- Owner accepted Step 02 with the browser verification gap documented. Include fonts, focus, controls, scrolling and column layout in the Step 09 visual checkpoint.
- Next: Step 03 - Card rendering. Review the deck mapping and existing card components.

### 03 - Card rendering | Complete

- Started clean on `main` at `17746d2`. Integrated 54 exports in `apps/web/public/zonda/cards/` and the packet manifest in `src/game/cards/deck.json`. Updated `PlayingCard.tsx`, `table/{BattleArea,ResourceArea}.tsx` and `presentation/timelines/diamonds-draw-sequence.ts` under `apps/web/src/game/`. Preserved card IDs and existing interaction/animation ownership. No new tests.
- VERIFIED: `pnpm check`, `pnpm --filter web build`, `git diff --check` passed. Also built with `pnpm --filter web exec vite build --base /regicide/ --outDir /tmp/zonda-base-03`. Confirmed compiled `/regicide/zonda/` prefix, identical manifest, and byte-matched 54 files in public and both builds against the packet (excluding Zone.Identifier). Reconciled each suit's 2-10 SVGs, animal ace and jack/queen/king WebPs, Seer and Cordillera. No deployed check.
- VERIFIED in live solo: all four suits, spades companion, hearts Jack, solo Jester, stacked backs and accessible Discard zero. Selected 10 of diamonds (pressed, raised, mint), played it, saw compact 10 and diamond, health 20 to 10, Tavern 32 to 31. Discarded 3 and 7, Discard became 2. No console errors. Stopped browser.
- Evidence: `../zonda-evidence/step-03/` at 1x. Compared normalized `board-crop.png` and `reference-crop.png` with `390.png`, `played.png`, `discard.png` and desktop. Corrected translucent unavailable cards that showed adjoining art through them. Art proportions and indices match; current layout remains straight, played cards 64x96, no fan or sheet (06-08, 12). Full-page captures named by viewport: 320x568, 360x740, 430x932, 768x1024, 1366x768, 1440x900, 844x390. No horizontal overflow, all eight indices exposed at 320, vertical scroll on short screens. Browser CLI did not offer reduced-motion emulation; checked settled frames. 200% zoom not checked.
- Follow-up at `8f7883f` (clean start): verification only, no app changes. `pnpm check` and `pnpm --filter web build` passed again. Both browser sessions stopped, no console errors.
- VERIFIED in live solo at 390x844, 1x: sampled animation frames during button activation rather than after the CLI returned. The moving 2 of diamonds showed rank 2 and loaded `diamonds.svg` at full opacity, moving from y678 to y570 before landing at y261 (64x96). Health 20 to 18, no draw due to immunity. Discarding 10 of clubs showed loaded `clubs-10.svg` moving from y699 to y597, shrinking from 72.6x108.9 to 36x54. Discard 0 to 1, attack controls restored. Draw motion not separately observed.
- VERIFIED 200% layout equivalent for 1440x900 via 720x450 CSS viewport at DPR 2 (`../zonda-evidence/step-03/zoom-equivalent.png`, `zoom-selected.png`). Body width 720, focused 4 of diamonds bottom 437.5, Space selected it, Shift+Tab reached Play cards at y78.5-132.5, Enter played it. Native browser zoom shortcut did not change DPR; this checks reflow and keyboard reachability, not browser chrome zoom.
- Next: Step 04. Read its Home and invitation references and inspect the existing entry and AI settings flows.

### 04 - Home, invitations and AI settings | Complete

- Started clean at `7bf8f9a`. Updated `apps/web/src/App.tsx`, `entry/{Wordmark,EntryScreen,InvitationScreen,NicknameForm}.tsx` and `profile/AiSettingsScreen.tsx`. Shared validated nickname form and scene, live footer, brief How to play dialog (full rules in 12), themed settings and recovery. No transport changes or new tests.
- VERIFIED: `pnpm check` and `git diff --check` passed after formatting and lint fixes. Browser: blank nickname rejected, corrected to create co-op, separate guest rejected blank with invite retained, joined as Luz and query cleared, reloaded into same lobby. Malformed link rejected. Solo opened with Tavern 32, Discard 0. Opening host invitation warned about replacement; Resume restored solo. Rules opened and Escape closed. AI settings showed no key and model choices; no credentials entered or paid calls. No console errors observed. Browser stopped.
- Compared `../zonda-evidence/step-04/{ref80,ref916}.png` (normalized Home crops) with `home.png`, `invite.png` at 390x844 1x. Scene and actions aligned (Home y537/606, join y650); focus rings present, minor label baseline differences. `desktop.png`, `invite-desktop.png` at 1440x900 show centered 480px columns, all controls visible; Home bottom padding scrolls 21px. `short.png` at 320x568 shows keyboard-reachable join and back. `keyboard-height.png` at 390x400 mobile/touch 1x shows focused field and both actions visible with reduced available height. `settings.png` captures settings.
- NOT VERIFIED: physical soft keyboard / OS insets (used reduced viewport and keyboard navigation), native zoom, forced restore or profile failures, key mutation and actual replacement. Recheck device behavior at 09. No motion emulation available; static entry frames.
- Next: Step 05 only. Open Lobby references and inspect host/guest permissions and AI controls.

### 05 - Lobby | Complete

- Started clean at `9aa06de`. Changed `apps/web/src/lobby/LobbyScreen.tsx` only: cropped scene, four numbered or colored seats, host/viewer labels, bottom host actions, AI setup disclosure and named guest waiting state. Retained host authority, share/copy handlers, budget, charge warning and existing start behavior. No new tests.
- VERIFIED: `pnpm check` and `git diff --check` passed. Separate host and guest browser tabs plus supported HTTP joins showed 2, 3 and 4 seats, live updates and a fifth join rejected with lobby-full 409. Guest refresh retained four seats and no buttons. Closing host tab left guest waiting for the same host; closing guest tab kept the seat. Host started a human-only full table (Tavern 22, Discard 0). AI disclosure showed unavailable setup in this session. No console errors observed on successful flows. Browser timed out switching tabs during early captures; repeated with fresh sessions and stopped browsers.
- VERIFIED: browser lacked native Share, offered Copy invite link instead, reported Link copied and pasted URL text into another tab. The nickname field truncated the paste at 32 characters, so used the actual game ID for successful invitations. No private links in evidence.
- Compared `../zonda-evidence/step-05/{ref80,ref916}.png` normalized Lobby frames with `host.png` and `guest.png` at 390x844 1x. Scene, seats and bottom controls align within a few pixels; live names/order differ, Copy expands without Share, open-seat dashes finer. `desktop.png` and `guest-desktop.png` at 1440x900 show a centered 480px column. Fixed long-name overflow (495 to 320px at 320x568); `short.png`, `settings.png` (360x740), `guest-long.png` (390x844) show truncation, scrolling and wrapped waiting title. Tab reached Start. Static captures, no reduced-motion emulation.
- Native Share unavailable, no paid AI or key operations attempted.

#### Clipboard fallback follow-up

- Started clean at `7ead818`. Verification only, no application changes. `pnpm check` passed. Created a live co-op lobby. No console errors; browser stopped.
- `bin/browser` rejected navigation to Chrome site settings. Opening a blank tab left the host document reporting focus, and a background-tab attempt did not surface the manual field. No clipboard rejection observed. Native Share was unavailable. No new visual changes or captures.
- VERIFIED by the owner: the manual copy fallback works when the browser denies clipboard writes.
- Next: Step 06. Open the Board and Desktop references and inspect the table components, presentation anchors and game view.

### 06 - Table, enemy and battlefield | Complete

- Started clean at `a88b876`. Changed `apps/web/src/game/PlayingScreen.tsx`, `cards/PlayingCard.tsx` and `table/{GameTable,PlayerArea,ResourceArea,EnemyArea,BattleArea}.tsx`. Centered charcoal table, teammates and solo ability, stacked piles, enemy stats, grouped responsive plays with internal scrolling. Menu lists players and History lists current enemy cards only. Full overlays/history remain later work. Existing decision and hand surfaces retained.
- VERIFIED: `pnpm check`, `git diff --check`. Real solo showed 2 Jesters and 0 discard. Animal diamond + 8 spades overlapped with readable indices, changed Tavern 32 to 30, health 20 to 11 and shield 0 to 9, leaving 1 damage. Four humans via host UI and three HTTP joins: fixed repeated Player prefixes, saw long-name truncation and 5-card counts. Single Jester cancelled immunity and choosing Luz transferred play. Browser commands timed out on initial attempts; retried after observing current state. No console errors on successful flows. Browser stopped.
- Compared normalized Board and Desktop in `../zonda-evidence/step-06/{board,desktop}.png` against `solo.png`, `play.png`, `team.png`, `jester.png`, `active.png` (390x844), `short.png` (320x568), `wide.png` (1440x900), 1x. Header, stacks, portrait and play heading close to reference; stats a few px higher, suit lighter, one group centered, legacy actions lower. Desktop centered. No reduced-motion emulation available. Short screens scroll.
- VERIFIED by the owner: two-row wrapping, seven plays totaling 12 cards and overflow scrolling all worked as expected.
- Next: Step 07. Open the Turn and Board references and inspect the hand, decision controls, selection logic and presentation timelines.

### 07 - Hand and turn surfaces | Complete

- Started clean at `edf2bfb`. Changed `apps/web/src/game/{PlayingScreen.tsx,cards/PlayingCard.tsx,table/{GameTable.tsx,DecisionArea.tsx,PlayerHand.tsx,table.types.ts}}`. Responsive fan, pressed lift and keyboard outline, current stats, damage coverage, Clear, named waiting state and stable action slots. No new tests or server changes.
- VERIFIED: `pnpm check` and `git diff --check` passed. Live solo: 8 cards, selected 9 diamonds, Tab and Enter played it, health 20 to 11, Tavern 32 to 31 and hand back to 8. Defense disabled at 8/10, Shift+Tab and Space raised adjacent cards to 18/10, Clear reset to zero, discarded 10 hearts and returned to attack with 7. Separate keyboard selection paired animal hearts and 8 spades. Human co-op via HTTP hosts and browser guest: 7/6/5 cards at 2/3/4 seats. Reopening the app restored Luz's turn and 7 cards. No console errors observed. Browsers stopped.
- Compared Turn Attack, Defend and Wait at 390x844 1x: `../zonda-evidence/step-07/compare.png` (reference above live), `attack.png`, `defense.png`, `wait.png`, `focus.png`, `solo.png`, `three.png`, `four.png`. Action y770, aligned fan and headings, coverage bar a few px lower. Live unavailable cards remain gray, no solo Yield, current values not forecasts (11), public plays not discard history (13), waiting selection deferred (10). `wide.png` centered at 1440x900. `short.png` 320x568 scrolled to actions, eight indices exposed, no horizontal overflow. `zoom.png` 720x450 DPR 2 (200% layout equivalent), focused Play bottom 437.5. Settled frames; native zoom and reduced motion emulation not available. Did not force rejection, disconnection mid-command, AI pause or defeat.
- Next: Step 08 only. Open Reference, Controls, Decisions and Results and inspect existing overlay and game-over flows.

### 08 - Overlay, decision and results presentation | Complete

- Started clean at `dc6fba4`. Under `apps/web/src/`, updated `App.tsx`, `game/PlayingScreen.tsx`, `game/table/{GameTable,BattleArea,DecisionArea}.tsx` and `table.types.ts`; added `TableSheet.tsx`, `BattleHistory.tsx` and `Results.tsx` in that table directory. Native modal Players and current-enemy History sheets, direct Jester choices with counts, result scenes, live markers and participants/rank. Retained the working Back to home exit; removed duplicate New solo game alias that also returned home. No new tests or server changes.
- VERIFIED: `pnpm check` and `git diff --check` passed after formatting and lint fixes. Live solo played 10 hearts, saw it in History, discarded three cards, played 3 spades, accepted defeat against Jack of Spades. Saw 0/12, both plays in result History, Back to home returned to entry. Close focused on open, Escape restored trigger, landscape History scrolled 144px with header fixed. Four humans via real HTTP joins: Players showed four counts, Back to game restored menu focus, History showed No plays yet. Desktop dialog x480 width480 at 1440x900. No console errors observed. Browser stopped.
- Evidence `../zonda-evidence/step-08/`: `refs.png`, `comparison.png` (normalized History and Defeat pairs plus center crops of desktop), `history.png`, `loss.png`, `menu.png`, `team.png`, `team-history.png` at 390x844, `wide.png`, `loss-wide.png`, `team-wide.png` at 1440x900, `team-short.png` 320x568 and `short.png` 844x390. 1x settled frames, no reduced motion emulation. History sheet top within 4px, larger close target. Defeat title, moon and markers close; solo instead of co-op, no invented final-hit details, single exit lower than reference primary.
- Deferred frames: Reference Card inspection and Controls Game settings need triggers/preferences (12); Controls Confirm yield and Decisions Yield need prompts (11); Decisions Jester selection/confirmation remains 11. Reference Battle history Full game, actor/effect details, winning history, outcome detail, fresh solo and room continuity need 13. Win snapshot has no battle.
- VERIFIED by the owner: multiplayer Jester choices, victory including awarded rank, co-op defeat and participant layout. The owner approved Step 08.
- Next: Step 09 only. Review all nine boards and the viewport matrix against the evidence from Steps 02-08. Stop before UX.

### 09 - Visual checkpoint before UX | Complete

- Started clean at `4b6faac`. In `apps/web/src/game/table/`, `BattleArea.tsx` now shrinks the reserved field from 166 to 106px on short screens and keeps the latest play visible on resize. `PlayerHand.tsx` uses the smaller fan through 760px height. No new tests. `pnpm check`, `pnpm --filter web build` and `git diff --check` passed.
- VERIFIED live solo: all three font faces loaded. Before, 360x740 and 1366x768 required 813 and 819px page height. After, both fit exactly. Selected and played 10 diamonds, Jack of Spades fell to 10/20, Tavern 31, defense 0/10 with disabled Discard. No console errors. Browser stopped.
- Paths below relative to `../zonda-evidence/`. `step-09/boards.jpg` summarizes all nine packet PNGs; `live.jpg` summarizes prior captures (06 lower controls superseded). `step-09/{360,laptop}.png` before, `{360-fixed,laptop-fixed,played}.png` after. `320.png` full-page 320x568 requires scrolling, eight exposed indices; `menu.png` Players. `430.png` 430x932 and `tablet.png` 768x1024 show centered fan and column. `zoom.png` 720x450 DPR2 layout equivalent, focused Close and visible footer; landscape scrolling in `step-08/short.png`. Settled 1x otherwise. No native zoom, reduced-motion emulation, physical keyboard inset or notched device check.
- Home and invitation `step-04/{home,invite}.png`: scene and action baselines align, visible focus. Lobby host and guest `step-05/{host,guest}.png`: matching crop and seats, expanded Copy without native Share. Prior long-name and reduced keyboard-height checks in 04-05.
- Board one row `step-06/play.png`, `step-09/played.png`: grouped pair and single compact play, counts legible. Board two rows: owner verified wrapping and overflow in 06 but no matching live capture. Desktop `step-09/wide.png` vs `step-06/desktop.png`: centered single column, different battle density. Turn attack/defense/wait `step-07/compare.png`, `step-09/defense-pair.png` normalized 390x844: action y770, stats slightly higher and coverage slightly lower, gray unavailable cards. Private wait planning 10, forecasts 11.
- Decisions Jester `step-06/jester.png` predates 08; owner verified direct choices in 08. Selected target and confirmation, Decisions lethal Yield and Controls normal Yield need 11. Controls settings and Reference inspection need 12; Players is not settings. Reference History and Results defeat `step-08/comparison.png`: similar sheet edge, moon and markers, solo content and one exit. Full history, details and continuity need 13. Results victory owner verified in 08 but no live crop in evidence.
- VERIFIED by the owner: remaining two-row battlefield and victory comparisons. The owner approved closing the Step 09 visual gate.
- Next: Step 10 only - private planning and selection reconciliation.

### 10 - Private planning and selection reconciliation | Complete
- Started at `4b6faac`, retaining Step 09 changes to BattleArea, PlayerHand and this file. `apps/web/src/App.tsx` keys the screen by game and viewer. `game/PlayingScreen.tsx`, `game/interaction/selection.ts` and `game/table/PlayerHand.tsx` share waiting/attack selection rules, intersect IDs with each new hand, revalidate and clear incompatible modes or accepted submissions. No transport changes.
- VERIFIED: `pnpm check`, `git diff --check`, `pnpm verify:http` (50 requests, rerun after surrounding command timed out). Two independent browser tabs. Bruno toggled 10 hearts by click and Space while waiting. Identical network request listings before and after, no Play, Alba still at 0 plays. After Alba played 10 spades, Bruno retained the pressed card and had Play 1 card without autosending.
- VERIFIED: explicit offline Play showed HTTP 0, kept selection and allowed retry. Only expected disconnected console error. Retry removed the played card, cleared selection and advanced to Jack of Hearts with Bruno still active. Alba's private 7 hearts stayed pressed through that enemy change, a draw from six to seven cards and turn transfer after Bruno's diamond companion + 9 spades. New 7 diamonds unavailable with reason. Reopening restored Alba's turn and one play, no persisted selection. Browser stopped. Did not force a server-side rejection, socket frame capture or out-of-order delivery. No supported way found to remove a waiting player's selected card independently of their action.
- `../zonda-evidence/step-10/` settled 1x `wait.png`, `turn.png` at 390x844 and `desktop.png` at 1440x900. Compared Turn/Wait with normalized `../zonda-evidence/step-07/wait-ref.png`: same decision and footer placement, centered desktop column. Seven cards rather than four, raised mint selection and gray incompatible options per written override. No reduced-motion emulation available.
- Next: Step 11 only - accurate forecasts and safe decisions.

### 11 - Accurate forecasts and safe decisions | Complete

- Started `83069db`, preserving pending BattleArea, PlayerHand and progress edits. `packages/game-engine/src/{game-engine,index}.ts` shares public attack/yield forecasts with combat calculations. `apps/web/src/game/{PlayingScreen.tsx,interaction/selection.ts,cards/PlayingCard.tsx,table/{DecisionArea.tsx,DecisionPrompts.tsx,PlayerHand.tsx,table.types.ts}}` renders effects, invalid reasons on focus, named Jester choice and explicit yield confirmations keyed by game/revision. No new tests, dependency, server or protocol changes.
- VERIFIED: `pnpm check`, `pnpm --filter @regicide/game-engine test` (122 passed), `pnpm verify:http` (50 requests), `git diff --check`. First solo session lost live sync during engine edits and restore returned 404; fresh sessions worked. No console errors in subsequent checked flows. Browser stopped.
- VERIFIED four seats via browser host and HTTP joins: 2 diamonds capped to one draw. Escape dismissed yield retaining selection. Jester offered four eligible seats, named Luz, allowed View hand and reopening, then Give turn to Vale (self). After cancellation 7 spades vs Jack of Spades showed 20 to 13, shield 7, incoming 3. Confirmed yield skipped that attack and required 10. Seven insufficient, Clear reset, 9+2 enabled discard. Solo: keyboard unavailable reason, 8 spades blocked 8 of 10, 6 hearts at 12 health showed 6 left, incoming 2 and one recovery (discard emptied). 7 diamonds previewed overkill and five draws; immune 6 clubs recruited exactly (Tavern 33 to 34 and enemy changed). Both solo Jester uses refilled the hand, zero disabled.
- `../zonda-evidence/step-11/`: normalized `{attack,defense,choice,yield}-pair.png` at 390x844 against Turn, Decisions Jester and Controls normal yield; `{attack,choice,yield}1440.png` centered column at 1440x900. Settled 1x, no reduced-motion emulation available. Comparable decision/footer heights, gray incompatible cards, extra View hand, normal yield slightly higher/taller with outlined Cancel. Captures before minor effect-label casing and focus feedback. At 320x568 `reason320.png` supersedes `invalid320.png` (moved hint above totals); `capped320.png`, `exact320.png`, `overkill320.png` show effects. Multi-effect hands require scrolling to actions on short screens. Browser center-click timed out on an overlapped card at 320; used keyboard.
- NOT VERIFIED: exact Queen 23/30 example with six discards, two fours for eight, rapid repeat submission, zero/no-defense or accept defeat, fatal yield 15 vs 14 including Decisions comparison, outside dismissal and live revision invalidation. Solo yield is illegal by streak, multiplayer has no solo rescue, so no legal yield with that rescue found. No injected state. The owner approved closing Step 11 with these checks outstanding. Future follow-up: consider a deterministic flow to reach these states for manual verification. No such flow was added.
- Next: Step 12 only - inspection, rules, preferences and accessibility.

### 12 - Inspection, rules, preferences and accessibility | Complete

- Started `83069db` preserving all pending work through Step 11. Web only: `src/{main.tsx,entry/EntryScreen.tsx}`, `src/game/{HowToPlay.tsx,Preferences.tsx,preferences-context.ts,cards/{PlayingCard.tsx,Inspection.tsx,artwork.ts},presentation/GamePresentationProvider.tsx,table/{DecisionArea.tsx,GameSettings.tsx,GameTable.tsx,TableSheet.tsx,sheet-context.ts}}`. No new tests, dependencies or boundary changes.
- Added hold/context menu/I inspection and a full-size list via Game menu > Inspect hand. Shared rules, local switches, OS motion subscription and presentation bypass, live turn notices, native modal focus and touch handle dismissal. No working audio found, so no sound switch.
- VERIFIED: `pnpm check`, `git diff --check`. Home rules and Escape focus return. Solo at 390x844: mouse selection, I and Shift+F10 opened Ace of Hearts with Guanaco, full art and Heart power. Escape restored pressed card; Space deselected. Nested Inspect hand > 2 of Diamonds returned focus through both sheets. Local previews off and reduced motion on survived reload; computed card transition property none. Two selected kept current 20/20, attack 10, shield 0, unavailable reason and legal Play 2 cards. Submitted into defense 0/10 with Discard disabled. HTTP host yielded and discarded a 10 while browser guest read History: modal status changed Turn: Luz to Your turn, Close retained focus, Escape returned to History. Final flows had no console errors. Browser stopped.
- `../zonda-evidence/step-12/{inspect,settings}-compare.png`: 1x Reference/Controls against 390x844 and centered 1440x900 column. Settings top within a few pixels after tightening navigation, two switches and extra Inspect hand/Players rows. Same 142px art width; different live Ace, extra companion name and keyboard focus ring. `short.png` 320x568 touch viewport (no page overflow); `landscape.png` showed focus offscreen after rotation. Fixed via sheet resize observation, retested 568x320: Inspect hand bottom 226, footer visible (`landscape-fixed.png`).
- NOT VERIFIED: real long hold/release, physical right-click, touch swipe dismissal, OS motion changes, true 200% zoom, spoken screen reader output and reconnect mid-animation. Browser wrapper supports touch viewport emulation but not direct long press/right-click or OS motion overrides; Ctrl++ did not change viewport or pixel ratio. The owner approved closing Step 12 with these checks outstanding. Follow up on touch and desktop devices, including focus and selection after dismissal.
- Next: Step 13 only - public history, outcomes and continuity.

### 13 - Public history, outcomes and continuity | In progress

- Started clean at `965be11`. Changed `apps/web/src/{App.tsx,game-session/{public-history,session-state,useGameSession}.ts,game/PlayingScreen.tsx,game/table/{BattleArea,BattleHistory,GameTable,Results}.tsx,game/table/table.types.ts}`. Session-scoped public history, current/full filters, effects and grouped discards, final battle, factual results and fresh solo restart. No new tests, dependencies or server/protocol changes. See decisions for room limitations.
- VERIFIED: `pnpm check`, `pnpm verify:http`, `git diff --check`. Browser solo: caught incorrect base-health deltas, fixed to subtract damageDealt, verified 20 → 17, recovered 3, discarded 3. Defeat at 1/12 showed 10 health remaining, History retained 14 → 10, 17 → 14, 20 → 17 latest first. Navigating away and restoring showed partial, unattributed plays. New solo game opened a different Jack, 0 plays, Castle 11, Tavern 32, discard 0 and two Jesters.
- VERIFIED: HTTP host Rio yielded and discarded seven while browser guest Luz kept History open. Your turn and Rio's discard appeared; Escape restored focus. Guest 10 clubs recruited Jack of Diamonds. New enemy Jack of Spades had zero plays; Full game showed both enemies and 20 → 0 recruitment. Host fatal yield produced co-op defeat, both names, 16 enemy health left and 1/12. Guest Back to home returned to entry; authenticated host GET still returned game-over loss with both players. No console errors at finish. Browser stopped.
- `../zonda-evidence/step-13/`: `history-compare.png` caught stretched cards. Fixed alignment and made discarded identities expandable. `history-fixed-compare.png` and `results-compare.png` compare cropped 1x Reference and Results with 390x844 and centered 1440x900. Three live plays raise sheet vs two in reference; solo defeat has same scene and aligned primary restart, shorter explanation. `coop-full.png`, `coop.png` show co-op fallback without lobby button. 320x568 results scrolled vertically without horizontal overflow; History close reachable.
- NOT VERIFIED: victory in either mode, awarded rank and winning final battle, duplicate/late delivery and live revision gaps. Guards reviewed in source only. The real local flows used did not produce these states. No injected events or fixtures. Next: use supported live flows to verify these cases and compare victory, or request owner exception for outstanding coverage. Do not advance to 14 yet.

### Manual scenario setup | Complete

- Started clean at `b26a7cd`. Added [playable scenarios](scenarios.md) to `tools/game-cli/src/`, isolated dev session creation and one-time seat links in `apps/server/dev/`, updated server scripts/type checking and the verification skill. No new tests, production endpoints, web app or game rule changes.
- VERIFIED: all 30 named positions construct and project through `toGameView` for each seat. `pnpm check`, `pnpm --filter server build`, `git diff --check` passed. `pnpm verify:http` passed 50 requests on the already running server.
- VERIFIED after owner restart: `pnpm verify:http` (50 requests). CLI links opened playable Zonda tabs. Queen of Clubs 23/30, shield 7, six discards: 6 of Hearts previewed 17 health, 8 incoming, six recovered. Played it; two fours covered 8/8 and enabled Discard 2 cards. `stale-decision`: with Yield open in one Alba tab, playing 10 of Hearts in the other replaced the prompt with co-op defeat. This exercised a terminal update, not a nonterminal prompt change.
- VERIFIED: `solo-victory` 10 of Clubs produced Gold and 12/12; History retained the King, 20 → 0 and recruitment. `coop-victory` showed Victory in both tabs, ALBA + BRUNO and 12/12. Bruno exited to home while Alba retained Victory. No console errors in checked flows. Browser stopped. `bin/browser newpage` also reported no selected page on plain home despite creating tabs. Documented recovery via pages and selectpage.
- NOT VERIFIED: remaining positions in the browser, duplicate/late delivery, revision gaps and victory visual comparison. Step 13 remains open. Resume with the visual comparison and outstanding transport coverage; no simulated events.

### 14A - Viewport management and adaptive layout | In progress

- Started clean at `e0b5bbb`. Web only: `apps/web/index.html`, `src/index.css`, entry screens/Wordmark/NicknameForm, LobbyScreen, PlayingScreen, cards/Inspection and PlayingCard, table/GameTable, table.css, ResourceArea, EnemyArea, BattleArea, DecisionArea, PlayerHand and Results. Bounded dynamic shell, native keyboard resize request, internal overflow, responsive grid, grouped card sizing, separate suit effects and results artwork crop. No rules, transport, assets, dependencies or tests changed.
- VERIFIED: `pnpm check`, `pnpm --filter web build`, `git diff --check`. `../zonda-evidence/step-14a/` holds local screenshots. 320x568 `before.png` had 729px document height; `multi-fixed.png` has eight visible indices, two selected, 20 → 0, overkill, Recover 0 and ×2 damage. Root height 568 and action bottom 562 before and after selection. Deselection showed exact recruitment. `desktop-multi.png` at 1440x900: centered 480px column, root 900 and action bottom 860. Compared with Board/Turn/Desktop: tighter mobile spacing, separate effects row, capped desktop height 860 instead of 844.
- `history-desktop.png`: 12 cards in seven plays on two rows. `history-mobile.png` exposed unwanted intrinsic height; corrected grid minimum, `history-fixed.png` shows latest row and reachable controls, `history-sheet.png` shows independent history. `defense.png` covered 8/8 with two fours; `jester.png` three eligible choices after playing Jester. `home.png`, `lobby.png`, `waiting.png` cover home, real invitation join, full four-seat guest lobby and waiting with three teammates. Solo Gold 12/12: `victory-desktop.png`, `victory-fixed.png` (reduced title and adjusted short crop after sun overlap). Browser wrapper intermittently timed out and lost sessions; reopened fresh positions. No console errors in checked waiting or final multi-selection flows. Browser stopped.
- NOT VERIFIED: other dimensions (owner hold), physical keyboard/toolbar/safe-area behavior, increased text, landscape, full visual matrix and normalized overlays, all overflow and dialog paths, defeat after changes, duplicate/late deliveries and revision gaps. Next: await owner direction, then finish deferred comparisons and Step 13 gaps before closing acceptance. No other sizes authorized yet.

### 15 - Boss information and attack feedback | Complete

- Started clean at `8d910cc`. `apps/web/src/game/table/{GameTable,EnemyArea,DecisionArea}.tsx` share one valid attack preview. `packages/game-engine/src/game-engine.ts` exposes uncapped damage from the existing calculation. `cards/PlayingCard.tsx` retains suit colors on dimmed cards. `table/table.css` lets the battlefield shrink to 80px on short screens after the initial 320 x 568 capture showed a clipped action row. Added `turn-outcomes` to `tools/game-cli/src/scenarios.ts` and `docs/zonda/scenarios.md`.
- VERIFIED at 390 x 720 with reduced motion. `../zonda-evidence/step-15/comparison.png` pairs each normalized reference (left) with browser UI (right): `idle.png`, `normal.png`, `exact.png`, `overkill.png`. Your turn alone, 4 damage with Recover 4 and Draw 4, Recruit the Jack with 10 damage, Overkill with 11 damage and Recover 9. Health 10/20, 10 → 6, then 10 → 0 on both defeats. Hand origin 537.6px, action row 656px, only selected cards rise. Step 14 spacing places the boss slightly lower than the mockup. Real names, piles and two previous spades differ; no duplicate 10♠. Idle capture includes keyboard focus on the menu.
- VERIFIED `320x568.png`, `390x844.png`, `1440x900.png` fit without page scrolling. `long.png` Queen of Diamonds; `blocked.png` immune club, 8 incoming; `shield.png` 8 → 0 with shield 7 → 17; `crowded.png` internal scroll 118px in 50px, latest visible; `final.png` Victory, not recruitment. `off.png` actual metrics and Play 2 cards without projections. Space deselected; Escape closed settings. Browser timeout during shield recapture resolved with fresh session. No console errors on final check. Browser stopped.
- Passed `pnpm check`, `pnpm -r test` (127), `pnpm --filter ./apps/web build`, `git diff --check`. No new tests, server or protocol changes. No deployment. Step 15 checks do not close earlier acceptance gaps.

## Entry template for subsequent sessions

```text
### NN - Scope | Complete / In progress / Blocked
- Starting HEAD and relevant local changes:
- Changes and files:
- Commands and outcomes, including baseline failures:
- Manual verification: VERIFIED / NOT VERIFIED / INCONCLUSIVE; behavior and evidence:
- Visual comparisons: board/frame, viewport, capture paths, differences:
- Decisions, blockers and deferred items (owner step):
- Next action:
```

Use only applicable fields. For 01 the checkout, packet availability and check result suffice. For 09 and 14 account for each reference frame individually. Never include tokens, API keys or private invitation URLs.
