# Zonda redesign - start here

This is the handoff for fresh Pi sessions. The owner approved the roadmap, with a lightweight Step 01 and **no new tests**. Step 00 is documentation only. No chat history is required.

## Resume prompt

> Read `docs/zonda/README.md` and follow it. Work on the next incomplete step only. Verify the work, update the handoff, and stop.

## Start a session

1. Work from the Regicide repository root. Read the applicable `AGENTS.md` files, including the one in each app or package before changing it. Check `git status --short --branch` and `git rev-parse --short HEAD`. Preserve local work, including work from previous sessions.
2. Read [progress](progress.md), [decisions](decisions.md) and the current step in the [approved plan](implementation-plan.md). Resume unfinished work first. Check the actual files rather than assuming an earlier observation is still true.
3. Read `../zonda/START-HERE.md` and its three linked specifications. All handoff paths in these documents are **relative to the repository root**, not this directory. The approved packet is a sibling checkout at `/home/facupelli/projects/zonda`. If missing, ask for it rather than inventing the design. Open the relevant PNGs before visual work.
4. Follow the approved step only. If a material deviation, new dependency, or server/protocol change seems necessary, explain why and get agreement before proceeding. The plan does not authorize commits or deployment.

## Sources of truth

- Visuals: `../zonda/previews/Zonda-*.png`. Compare the UI inside each frame, not the beige board, presentation labels or masks. SVGs in `../zonda/editable/` are for measurement, not runtime use.
- Layout and assets: `../zonda/docs/design.md`, `../zonda/assets/zonda.css`, `../zonda/assets/deck.json`.
- Behavior: `../zonda/docs/interactions.md`. Its private waiting selection requirement overrides the Wait illustration.
- Acceptance: `../zonda/docs/qa.md`. Use existing tools and manual verification, subject to the owner's no-new-tests constraint.
- Rules: [canonical rules](../regicide-rules.md), existing engine, server permissions and player-specific protocol views. Real state wins over example values. Never manufacture a pictured hand, hidden information or outcome.

## Verification policy

**Do not add tests.** No new test files, cases, test harnesses, screenshot suites, test dependencies or production shortcuts. The owner approved [dev-only playable scenarios](scenarios.md) for manual setup. Use `pnpm game scenario <name>` for Steps 11-13, then play through the real UI. Running existing checks and tests is allowed. Report unreachable states rather than injecting state or changing the rules.

- Use pnpm from the repo root. After web changes run `pnpm check` (format, lint, typecheck). Run the other existing commands specified by the step. Record baseline failures separately.
- For user-visible changes follow [the verify skill](../../.agents/skills/verify/SKILL.md) and read the Chrome skill for browser work. The developer owns the web (`localhost:3001`) and server (`localhost:3000`) processes. Do not start, restart or stop them unless explicitly asked. Use `bin/browser pages` first and `bin/browser` for browser operations. Stop browser sessions you created with `bin/browser stop`.
- Run `pnpm verify:http` when server behavior is affected or a browser failure may originate at the boundary. Never make billable AI calls, expose credentials, change billing or deploy. Use only existing safe mock paths for AI checks.
- For each UI step use the [visual comparison procedure](implementation-plan.md#visual-comparison-procedure). Keep captures outside the repository and app bundle, for example `../zonda-evidence/step-04/`. Record paths and differences, not credentials, private URLs or secrets.

## Finish a session

Review the diff and untracked files. Keep [progress](progress.md) as a current-state summary: status, verified behavior, evidence, remaining gaps and next actions. Replace superseded information instead of appending session logs; Git tracks history. Record lasting decisions or approved deviations in [decisions](decisions.md). If required verification is blocked, leave the step open and say exactly what is needed. Do not silently advance past the visual checkpoint. Report the result and stop. Do not start a second step in the same session.
