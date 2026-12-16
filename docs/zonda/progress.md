# Zonda progress

**Current status:** Step 15 is complete. Steps 11 and 12 are complete with owner-approved verification exceptions. Step 13 remains open for network delivery checks. Step 14 is implemented but final acceptance is on hold pending owner direction.

| Steps | Status |
| --- | --- |
| 00-10 | Complete |
| 11-12 | Complete with the exceptions below |
| 13 | In progress |
| 14A | Implemented; initial layout pass at 320 × 568 and 1440 × 900 |
| 14B | Pending owner direction on the remaining acceptance matrix |
| 15 | Complete; supersedes the original attack feedback and boss metrics |

## Verified

- **Step 11 - Decisions:** The Queen of Clubs forecast showed 17 health, 8 incoming and six cards recovered. Two fours covered the eight damage. A fatal yield showed 15 incoming against a hand worth 14, focused Cancel yield first and required explicit confirmation. Escape did not commit. Both fatal and nonfatal updates from a second tab closed stale prompts. Zero damage required no discard. An unpayable solo defense allowed explicit defeat or a Solo Jester refill. Play followed by Enter sent one successful request in the observed run.
- **Step 12 - Inspection and settings:** Keyboard inspection showed the card and its suit power. Escape restored focus to the same card without changing its selection. Preview and reduced-motion settings persisted after reload. History updated across a turn change without stealing focus.
- **Step 13 - History and results:** Verified victory and defeat in both modes, all three solo ranks, fresh solo restart and one co-op player leaving without resetting the other player's results. Gold showed 12/12 and retained the final battle. Normal reconnect restored known plays and labeled History partial. Co-op uses Back to home because the server does not support returning to the lobby without resetting the match.
- **Step 15 - Turn feedback:** Compared idle, normal attack, exact defeat and overkill against the approved reference at 390 × 720. Checked fit at 320 × 568, 390 × 844 and 1440 × 900. The hand and action row stayed fixed through selection changes. An exact final hit previews **Victory**; confirmed History can still say **Recruited to the Tavern** because the engine moves the exactly defeated King there.

## What remains

- **Step 11:** Verify outside-click dismissal and repeat submission while a request is deliberately held pending. Solo Jester rescue is legal during defense, not during yield.
- **Step 12:** Verify physical long press and release, right-click, swipe dismissal, screen reader announcements, OS reduced motion, native 200% zoom and reconnect during an animation.
- **Step 13:** Check duplicate, late and missing server updates. The CLI scenarios cover normal reconnect but do not simulate delivery faults. Keep the step open until there is a supported way to check these or the owner accepts the gap.
- **Step 14:** Finish the [acceptance matrix](implementation-plan.md#visual-comparison-procedure) when authorized, including physical keyboard and safe-area behavior, increased text, landscape, overflow and dialogs. Step 15's targeted viewport checks do not replace this pass.

## Checks and evidence

- `pnpm check`, 122 engine tests and 50 HTTP checks passed in the Steps 11-13 follow-up.
- Follow-up captures: `../zonda-evidence/steps-11-13-followup/`. Mobile Victory is close to Results, with slightly smaller headings and lower actions; desktop stays in a centered 480px column. The fatal-yield prompt is taller than the Decisions reference because of the metrics row and outlined secondary action.
- Step 15 captures: `../zonda-evidence/step-15/comparison.png` and the individual viewport and state captures in that directory.
- Earlier evidence is under `../zonda-evidence/step-NN/` and `../zonda-evidence/step-14a/`. Session history is in Git. See [decisions](decisions.md) for durable constraints and [scenarios](scenarios.md) for local setup.
