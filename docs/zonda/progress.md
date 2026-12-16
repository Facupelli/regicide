# Zonda progress

**Next: Step 02 - Theme, shell and shared controls.** Read [start here](README.md), then [the plan](implementation-plan.md) and [decisions](decisions.md). No previous chat is needed.

Update this pointer and the table at the end of each session. A blocked or partially verified step stays open. Never mark an unobserved behavior as verified.

| Step | Scope | Status |
| --- | --- | --- |
| 00 | Approved roadmap and fresh-session handoff | Complete |
| 01 | Lightweight baseline | Complete |
| 02 | Theme, shell and shared controls | Next |
| 03 | Card rendering | Pending |
| 04 | Home, invitations and AI settings | Pending |
| 05 | Lobby | Pending |
| 06 | Table, enemy and battlefield | Pending |
| 07 | Hand and turn surfaces | Pending |
| 08 | Overlay, decision and results presentation | Pending |
| 09 | Visual checkpoint before UX | Pending |
| 10 | Private planning and selection reconciliation | Pending |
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
