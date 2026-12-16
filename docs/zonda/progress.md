# Zonda progress

**Next: Step 11 - Accurate forecasts and safe decisions.** Read [start here](README.md), then [the plan](implementation-plan.md) and [decisions](decisions.md). No previous chat is needed.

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
| 09 | Visual checkpoint before UX | Pending |
| 10 | Private planning and selection reconciliation | Complete |
| 11 | Accurate forecasts and safe decisions | Pending |
| 12 | Inspection, rules, preferences and accessibility | Pending |
| 13 | Public history, outcomes and continuity | Pending |
| 14 | Final verification and polish | Pending |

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

### 10 - Private planning and selection reconciliation | Complete
- Started at `4b6faac`, retaining Step 09 changes to BattleArea, PlayerHand and this file. `apps/web/src/App.tsx` keys the screen by game and viewer. `game/PlayingScreen.tsx`, `game/interaction/selection.ts` and `game/table/PlayerHand.tsx` share waiting/attack selection rules, intersect IDs with each new hand, revalidate and clear incompatible modes or accepted submissions. No transport changes.
- VERIFIED: `pnpm check`, `git diff --check`, `pnpm verify:http` (50 requests, rerun after surrounding command timed out). Two independent browser tabs. Bruno toggled 10 hearts by click and Space while waiting. Identical network request listings before and after, no Play, Alba still at 0 plays. After Alba played 10 spades, Bruno retained the pressed card and had Play 1 card without autosending.
- VERIFIED: explicit offline Play showed HTTP 0, kept selection and allowed retry. Only expected disconnected console error. Retry removed the played card, cleared selection and advanced to Jack of Hearts with Bruno still active. Alba's private 7 hearts stayed pressed through that enemy change, a draw from six to seven cards and turn transfer after Bruno's diamond companion + 9 spades. New 7 diamonds unavailable with reason. Reopening restored Alba's turn and one play, no persisted selection. Browser stopped. Did not force a server-side rejection, socket frame capture or out-of-order delivery. No supported way found to remove a waiting player's selected card independently of their action.
- `../zonda-evidence/step-10/` settled 1x `wait.png`, `turn.png` at 390x844 and `desktop.png` at 1440x900. Compared Turn/Wait with normalized `../zonda-evidence/step-07/wait-ref.png`: same decision and footer placement, centered desktop column. Seven cards rather than four, raised mint selection and gray incompatible options per written override. No reduced-motion emulation available.
- Next: Step 11 only - accurate forecasts and safe decisions.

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
