# Status

Burialaid, first version. Checked December 31, 2026. Port 5206.

## Acceptance criteria

| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to a printed claim without help | Met | `tests/e2e/journey.spec.ts`, laptop and 360 px. No funeral director has tried it yet |
| 2 | The agency's answer on every worked example | Met, 10 of 10 | `tests/unit/engine`, `docs/BENCHMARK.md`. One Wisconsin example prints $190 for a sum that comes to $240; we follow the sum and say so |
| 3 | A cent over the limit changes the plan, and the advice names the way back | Met | `tests/unit/engine`, browser test |
| 4 | Pennsylvania falls when VA or Social Security pays, and recounts | Met | `tests/unit/engine` |
| 5 | Source and read date beside every figure | Met | Unit test that every rule names a source; Bill and funds screen |
| 6 | Uncovered states get the federal funds and a plain no | Met | Browser test with Ohio |
| 7 | F-10141 and 21P-530EZ filled in, claim sheets for the rest | Met | `tests/unit/product.test.ts`, and each page looked at. No agency has received one |
| 8 | Deadlines on the family and the list, nearest first | Met | `tests/api/families.test.ts` |
| 9 | Correct, undo, history | Met | API and browser tests |
| 10 | Isolation | Met | `tests/api/isolation.test.ts` calls every route as another home |
| 11 | Family link shows only what is needed, can be switched off | Met | `tests/api/share.test.ts`, browser test |
| 12 | axe WCAG 2.1 AA, keyboard | Met | Browser tests visit every page at 1280 and 360 px |

## Measured

On December 31, 2026:

- 188 unit and API tests pass. 16 browser runs pass (8 journeys, laptop and 360 px phone). Both counts are from January 1, 2027, with each workspace on its own time zone.
- On December 31 a clean copy after `npm ci` also passed, with the 144 tests there were then and the 14 browser runs, with the real blank forms and without them.
- Benchmark: 10 of 10 of the agencies' worked examples, against 7 of 10 for the leaflet's amounts. The rules were written from the same manuals, so this shows correct reading, not a caseworker's decision.
- Lighthouse on a phone profile: accessibility 100, best practices 100, search 100. Performance over five runs each: home page 98, 93, 100, 80, 84 (median 93); Wisconsin fund page 95, 95, 80, 97, 85 (median 95). The machine was busy with other builds the whole time (load 21 to 29), which is why the runs spread. We have no figure from a quiet machine yet.
- Home page: 244 KB in all, including code and fonts.
- `docker compose up --build` starts, passes its health check, opens the sample and prints a claim.
- `npm audit`: no known problems.

## Not done, and limits

- **Blank forms for Indiana, Colorado, Pennsylvania and Massachusetts.** Their sites refused us or we found no blank form. The claim sheet has the answers, and someone copies them onto the state's form.
- **Rules read second-hand.** Pennsylvania and Massachusetts regulations were read at Cornell's Legal Information Institute, not the state's own site, which refused us. Compare them with the state's text before selling there.
- **Two readings.** Indiana's manual and guide give different amounts, and Colorado's 2026 wording can be read two ways. We show both and plan with the smaller.
- The federal regulations were read in the 2025 printed edition.
- **VA's site is slow.** On December 31 its blank form took three minutes to download, and two earlier tries were cut off by our old, shorter limit. A print waits 15 seconds, then gives the claim sheet while the download goes on. Run `npm run forms` after installing.
- Email, Stripe and the contact address are off until the owner sets them. Without them, mail waits in the outbox and the site offers only the free trial.

## Needed from the owner

See the end of `docs/MARKET.md`. Before launch: a lawyer for `src/app/privacy/page.tsx` and `src/app/terms/page.tsx`, and one working funeral director per state to check a finished claim.
