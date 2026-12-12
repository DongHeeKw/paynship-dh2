# Step 6 — backend evidence that the owner can inspect

Country consistency follow-up (2026-12-06): `tests/harness/destination-confirmation.spec.ts` adds a current-clock HTTP/DB scenario with its own fictional account. It changes an authenticated saved country after order review, requires 409 and quota rollback for the stale expectation, accepts the corrected country, and proves a later profile edit cannot rewrite the accepted snapshot on retry. It exercises existing Auth, encryption, transactions and idempotency; no provider action or customs approval occurs. [Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md) records the owner-visible behavior and actual execution results.

Updated 2026-12-02. [Runbook and scope](../Reference/Testing/BACKEND_HARNESS.md) · [Specialist prompts](../Reference/Testing/prompts/AGENT_PROMPTS.md).

## Customer/business outcome

The owner can run one command and show a co-owner which backend stages actually ran, their evidence and the remaining release blockers. A green local test must never be presented as permission to sell every Korean product internationally. The existing customer storefront is not redesigned by this work.

Before: unit/fixture tests and preview browser journeys, plus one CI verification job, were difficult to connect to the business journey. After: a dedicated harness drives real HTTP routes, real local password/MFA authentication and real PostgreSQL persistence, with named Playwright steps and an HTML/JSON report. GitHub separates verification, backend rehearsal, customer/browser checks and evidence collection. Reusable prompts assign specialist responsibility.

## Boundaries discovered

- The current internal country-policy review deadline is November 11, 2026, already overdue. Current payable quotes must remain blocked. No rule date is extended here.
- Mexico is outside launch intake. Beijing, Austin (Texas sample), New York, Fukuoka and Osaka may enter review; this does not prove an eligible route.
- Actual Shopify, carrier, customs and physical HOME_HUB evidence is not available to this local test. Those boundaries remain explicit simulations or missing integration.
- Consolidation is advisory, and refunds/booking/physical intake are not made complete by a successful status transition.
- Local Docker was installed but its daemon was inaccessible to this account; passwordless elevated access was also unavailable. Official standalone Auth and workspace-local Ubuntu PostgreSQL binaries avoid requiring a Jenkins/Docker server.

## RED → GREEN record

Actual early failures were retained under `.tools/verification/backend-harness/` and dated `test-results/backend-harness/` directories:

1. Readiness/environment/report/TOTP regressions failed before `model.mjs` existed. The model then passed its assertions: green sample stages cannot authorize live sales, absent evidence stays unrun, inherited credentials/loaders are dropped, labels are escaped, and TOTP matches the independent RFC vector.
2. The provider contract test failed before its simulator existed. The implemented simulator binds one exact draft/amount and marks its transactions as test data. It is not an actual Shopify integration.
3. The first real DB run passed the migration and RLS smoke; local Auth initially lacked its explicit migration/search-path setup. The operator seed also exposed an incorrect column assumption. These were harness setup bugs, fixed against the actual schemas.
4. Real password/MFA checks passed, but the browser-login test matched the redirect query `?next=/purchase` too early. The assertion now waits for the actual URL pathname and visible purchase form; it was strengthened, not bypassed.
5. Today’s policy and Mexico refusal checks passed. The first historical process failed because a Date replacement did not expose own static APIs expected by Next. A failing clock regression was added, then the historical fixture clock was fixed while retaining native Date APIs. Production source dates and the host clock remain unchanged.
6. A retry on November 30 was not executed because the automatic approval review service hit a usage limit. Work resumed on December 1; this was not a safety rejection or a test result.

7. Concurrent submissions exposed a real backend error: raw quota SQL conflicts surface as Prisma `P2010` with PostgreSQL `40001`, while the old transaction wrapper only retried `P2034`/`P2002`. Three added regression cases failed (3 failed, 4 passed); the narrow conflict retry fix then passed all 7 cases. Retries remain bounded to three attempts; unrelated raw errors propagate. A real PostgreSQL probe independently checks the error shape, and connected duplicate submissions assert one request and one creation event.
8. Historical carrier checks exposed a fixture timezone problem: assigning a `timestamptz` to the existing `timestamp` column shifted it using the host timezone. The disposable DB now explicitly uses UTC and a fixture-only insert trigger; every journey checks its stored creation timestamp. The quota probe also now respects the actual positive-count constraint. Production date validation was not weakened.
9. A new provider failure regression failed before the simulator's failure control existed, then passed. The connected scenario creates one draft before a synthetic HTTP 503, expects ON_HOLD and no blind retry, then reconciles the same unpaid draft through the MFA operator API. It does not simulate a real card charge or claim a tested network timeout.
10. Report integrity checks reject missing, skipped, flaky and failed Playwright evidence. The CI summary is tested against missing/duplicate reports and failed, skipped or cancelled jobs. Focused Playwright tests are forbidden even outside CI.

Final execution results are recorded below. Earlier failed reports remain available; setup fixes are not relabelled as successful runs.

Final connected run: `20261201205752989-c0966a`, started **2026-12-02 05:57:52 KST** (`2026-12-01T20:57:52.989Z`). All five stages passed, with **12 connected scenarios, zero skipped/flaky tests and zero retries**. Snapshot SHA-256: `9ceac9ec997ff270f56cb4166d83a56f05b8a9e960b3ec0b4d4fa258982e1854`; base commit `4457b8df21c6a5d07a0621d3a515669b90dba1f7`, working tree dirty. The captured source and tests were identical for that run; later documentation result updates and a report-only mobile line-wrap fix are not included in its fingerprint. The same recorded results were re-rendered after that layout fix; backend/app/test source was unchanged.

Evidence lives in ignored `test-results/backend-harness/20261201205752989-c0966a/` (`index.html`, `readiness.json`, phase HTML reports, logs and `evidence-desktop.png` / `evidence-mobile.png`). `npm run verify:report` serves the latest attempt, including failures. Run 8 passed all five city journeys but failed a new test's incorrect expected status: a nonexistent provider draft returns 503 unavailable evidence, whereas a valid mismatched draft returns 409. The corrected test also asserts the order remains ON_HOLD. Client teardown now drains its list once so failure traces are not disrupted by double disposal. Final run 9 passed recovery without a new draft or a PAID event.

## Small module responsibilities

| Module | Responsibility |
|---|---|
| `scripts/harness/run.mjs` | Fresh source snapshot, disposable services, isolated env, staged execution and cleanup |
| `scripts/harness/model.mjs` / `report.mjs` | Evidence classification, destination blockers and readable HTML/JSON |
| `scripts/harness/network.mjs` / `provider.mjs` / `gateway.mjs` | Explicit local protocol simulation and external-fetch guard |
| `tests/harness/` | Real HTTP login, current gates and historical connected journeys |
| `.github/workflows/ci.yml` | Job graph, failure-aware summary and evidence artifacts |

The local Auth release archive is pinned by SHA-256. PostgreSQL is initialized from scratch for each run; the application uses a restricted runtime role. No remote DB URL is accepted from the owner's environment. Tests and application code execute from the same captured snapshot.

## Actual checks

| Check | Result |
|---|---|
| Harness isolation/clock/provider/report/CI-summary assertions | PASS — 10 assertions, no skips or retries |
| Disposable PostgreSQL migration + RLS smoke | PASS in actual local runs |
| Real local browser login/password/operator MFA | PASS — 3 connected scenarios in final run |
| Current policy and Mexico gates | PASS — 2 connected scenarios; five supported-place quote refusals plus unsupported MX |
| Historical connected journey | PASS — 7 scenarios: raw-SQL conflict, five city journeys, and failed-response payment recovery |
| Cleanup | PASS — private runtime directories removed and local DB/Auth/app services stopped |
| Existing customer/compiler browser CI suite | PASS — 26 desktop/mobile checks in 3.9 minutes, no retries; includes both reported icon URL variants, tab roles, order-only country selection and advisory consolidation |
| Report visual review | PASS — 1440px/390px, five stage cards, six destinations, every evidence link HTTP 200, detailed Playwright report rendered; no page overflow or JS errors. A long footer path initially overflowed mobile, then passed after wrapping. |
| Type-check / full unit suite / build / docs | PASS — 738 unit assertions across 81 files; type-check, production build and docs check passed. Build reports an existing unused ESLint-disable warning in `lib/admin/cache.ts`. |
| Offline product evidence | PASS — both existing test files; no live seller collection |
| Production environment (`npm run ops:check`) | FAIL / not configured — required app URL, encryption/Redis/payment/carrier settings and operator mapping missing; DB URL invalid. Real environment values were not changed or copied into the harness. |
| Dependency setup | PASS — pinned official Auth archive verified/extracted and PostgreSQL 16 available; local sandbox initially denied `tar`, scoped execution succeeded |
| New remote GitHub workflow | Separate evidence — check the exact pushed commit in GitHub Actions; this table records local execution only |
| Hosted OAuth/email, Shopify sandbox/live payment, carrier, real customs, physical dispatch/refund | NOT RUN / not implemented; no live-sale certification |

## Learning exercise

Three terms: **fixture** is controlled sample data; **contract simulation** tests a protocol without the external provider; **release evidence** establishes a specific real-world capability under current conditions.

Run `npm run verify:backend`, then `npm run verify:report`. Open one payment step and identify the signature rejection, exact-amount assertion and local simulator label. Then open the current-country step and explain why a correctly rejected quote is a passing safety test while the business route remains blocked.

The next useful business step is a narrow authorized pilot with an exact SKU and destination, current route evidence, actual provider sandbox verification and physical handling proof. A broad “all products/all cities” claim remains unsupported.

## Follow-up — identity, operations and evidence navigation (2026-12-02)

Expected result: a signed-out customer loses browser/API access; rejected expiry/CSRF/oversized requests cannot write data; only an MFA-verified super-admin can pause orders/payments, with an audit trail. The report landing page must show the newest attempt, even when it fails, and old links must retain their original evidence.

The new navigation regression failed before `report-location.mjs` existed, then passed. It covers switching latest, stable older runs, invalid pointers, traversal and symlinks escaping the report directory. The existing server previously resolved latest only once at startup. Its landing URL now redirects to a run-specific URL on every visit. No production API changed for this fix.

New connected scenarios cover browser logout, actual session refresh and refresh-token revocation, a clearly labelled expired-token fixture, forged/missing origins, oversized request bodies, no-store private data, retired chat rejection, and the actual `/api/admin-settings` endpoint. Synthetic customer/operator/password-only super-admin sessions must be denied settings mutations; only server-mapped MFA super-admin settings changes may succeed and create audit records. Paused or disabled payment attempts must leave quotes and provider drafts unchanged. All fixture operational settings are restored through the authenticated API.

Run 10 passed database setup, browser login/logout and MFA but found a test-contract mismatch: pinned Auth returns **403 / bad_jwt** for an expired token, rather than the test's expected 401. The test now checks that exact status, error code and expiry message. This is a harness expectation correction, not a weakened application check. Run 10 remains a failed artifact; later stages were not run.

Follow-up run **11** passed all five stages and **15 connected scenarios** (identity 4, current gates 3, historical journey 8), with zero skips, flaky tests or retries. Run ID: `20261202110130666-28ba39`; started **2026-12-02 20:01:30 KST**. Snapshot SHA-256: `1a5775455844ee84c2cef7fbc53f2dce7cbebcffe60f172e88ec243970e5695c`. These totals supersede the earlier 12-scenario run; earlier evidence is retained.

Harness integrity: **11 assertions passed**. Types, production build and docs check passed; the existing build warning in `lib/admin/cache.ts` remains. Desktop/mobile report inspection passed with all stage links HTTP 200 and no page overflow/JS errors. The actual viewer returned 307 to the newest run, 200 for the previous dated report, 404 for its private index/invalid paths, and 405 for mutations. Services and private runtime directories were cleaned up. Report screenshots and phase logs are under this run's ignored evidence directory.

The prior 738 unit assertions and 26 storefront/compiler browser checks remain the application baseline from the earlier December 2 run; this follow-up changed harness/tests/report navigation and corrected a documentation API path, without changing application behavior. Remote CI results must be checked against the exact branch commit in GitHub Actions; these local records do not stand in for that execution.

## Actual GitHub CI evidence — checked 2026-12-03

Published branch: `codex/backend-evidence-20261202`; commit `5e67767d5305f6d3891405337aa2c0a79a9c649f`. [Workflow run 46869050417](https://github.com/DongHeeKw/paynship-dh2/actions/runs/46869050417) completed successfully on December 2. All four jobs passed: verify, customer/compiler browser checks, connected backend rehearsal, and readiness evidence. This supersedes the earlier lack of remote execution evidence; it does not supersede the live-business blockers.

Remote results: **738 unit assertions (81 files), 18 offline product-evidence assertions, 11 harness integrity assertions, 26 desktop/mobile checks and 15 connected scenarios**. Migration/DB privilege checks, type checking, docs and production build passed. Backend stage counts were 4 identity, 3 current gates and 8 historical journey scenarios; no failed, skipped or flaky tests. The remote snapshot was clean, mode `GitHub Actions`, source hash `ef70e38460e113dcab567efe9f78824b1eb24a1563ae407e72232da2fb510a58`.

Downloaded and inspected the actual `backend-readiness` and `ci-readiness-summary` archives, verifying their GitHub-published SHA-256 digests. The backend archive identifies the exact commit and all five passed stages; the summary records all prerequisite jobs successful and exactly one backend report. Both explicitly retain `liveSalesAllowed: false`. The archived backend run is `20261202111737626-dbc87e`; an unchanged copy is available in local `test-results/backend-harness/` and its job summary under `ci-summary/`. GitHub artifacts are retained for seven days; a new run can regenerate evidence.

The original main checkout and its in-progress files were preserved. The commit was prepared in an isolated worktree and pushed to the separate CI branch; main was not merged and production was not deployed. This post-run record is a local documentation update; the published source commit remains the one identified above.

## Follow-up — payment races and late payment (2026-12-04)

Expected customer result: overlapping checkout cannot create two payment drafts; cancellation cannot claim success after payment creation starts; a cancellation completed first cannot be reopened as checkout. Concurrent paid callbacks must record money once and must not restart fulfillment. Payment arriving after a quote expires stays on hold, and subsequent review cannot change the paid amount.

RED: the response-gate test file initially failed to load because the helper was absent. A separate report regression failed because the old stage list allowed a pass without expiry verification. GREEN: implemented an explicitly released, ten-second-bounded local response gate with injectable scheduling; added the required `payment-expiry` stage. The focused harness suite passed 14 assertions. No production checkout or policy source was changed.

The connected tests hold a synthetic provider response after draft creation to establish deterministic overlap, then check the real database and real HTTP routes. The final stage restarts only the isolated app at October 20; it retains the actual original quote/expiry and the synthetic draft created at October 18. No DB paid/expiry field is edited to manufacture the result. Local Auth and the host clock remain current. This remains historical fixture/provider-contract evidence, not a live payment or current customs approval.

Local run `20261203155223456-1b3d49` started **2026-12-04 00:52:23 KST** and passed all six stages: 4 identity, 3 current-gate, 11 historical journey and 1 late-payment scenario (**19 connected scenarios**, no skips/flaky tests/retries). Snapshot SHA-256: `4a1e9ec11d74e119ea277273f8ac0e38309f01f93ac201739516754432cc79e7`; base commit `4457b8df21c6a5d07a0621d3a515669b90dba1f7`, working tree dirty. Cleanup passed. The private database and services were removed.

Type checking, production build and 14 harness integrity assertions passed. Desktop (1440px) and mobile (390px) report checks passed: six stage cards, six destinations, working detailed journey/expiry reports, every evidence link HTTP 200, stable old-run links, no page overflow or JavaScript errors. The destination table has its own horizontal scroll on mobile. Screenshots are stored with this local run. The first viewer check found the report server stopped; starting `npm run verify:report` and rerunning the check passed without an application change.

After the connected snapshot, the race test's failure cleanup was tightened to settle its pending response before client disposal, and the gate unit assertion was strengthened to fire a stale timer during a later operation. The 14 harness assertions and type check passed again. These two test-only refinements and this result documentation are outside that local snapshot; remote CI must verify the final committed source. The earlier 738 unit and 26 browser results remain the baseline until that new remote run completes.

Lesson: an overlapping request needs an observed synchronization point, not an arbitrary delay. An expiry test must keep the original stored quote and advance the isolated clock; changing the stored deadline would test a different event. A green simulated payment contract remains separate from actual provider payment, refund and settlement evidence.

### Actual follow-up GitHub CI — verified 2026-12-04

Published commit `4c73a6c43f793ba5b7846f2ee36752cdbed65ae1` on `codex/backend-evidence-20261202`. [Workflow run 47227403952](https://github.com/DongHeeKw/paynship-dh2/actions/runs/47227403952) passed all four jobs. Actual remote results: **738 unit assertions (81 files), 18 offline product-evidence assertions, 14 harness integrity assertions, 26 desktop/mobile checks and 19 connected scenarios across all six stages**. Database migration/RLS, type checking, documentation synchronization and production build passed. The final test cleanup and stale-timer assertions were included in this committed source.

The downloaded backend run is `20261203233105382-54aac9`, started **2026-12-04 08:31:05 KST**, mode `GitHub Actions`, clean working tree, source SHA-256 `38fd50a6ed6223c578de14c8c8a0198ebe7a12585e1a15dbf4f83a7eb27291c4`. Inspected the actual phase JSON: 4 identity, 3 current-gate, 11 journey and 1 expiry scenario, all passed with zero skips, flaky results or retries. All six stages, including cleanup, passed. Both readiness and combined CI summary retain `liveSalesAllowed: false`.

Verified the GitHub-published archive digests before extraction: backend `fdecf39394aa0c4422b81141aa805f4d44d68a70405710ad3afbc653944c6406`; summary `8b5748fd4623a3511d4c704732fea03ab11206693d61c7a23907399c5c955f40`. These two remote artifacts expire December 11 KST (December 10 UTC). An unchanged copy of the backend files is retained locally under `test-results/backend-harness/20261203233105382-54aac9/`, with the combined summary in `ci-summary/`; downloaded ZIPs and checksum metadata remain under ignored `.tools/verification/backend-harness/github-47227403952/`.

The viewer now opens this actual CI run. Desktop/mobile checks passed again against the downloaded report, including links, six stage cards, stable older reports, no page overflow and no JavaScript errors. Added local screenshots do not alter the downloaded evidence. This paragraph records results after execution and is a local documentation update outside the published source fingerprint. Main was not merged and production was not deployed. Actual hosted authentication, provider sandbox/settlement/refund, current trade evidence and physical HOME_HUB dispatch remain unverified.

## CI extension — local preview readiness (2026-12-05)

The `verify` job now also runs the existing `npm run app:test` command. Its nine assertions include the new fixed Discover preview entry and order-page warmup, plus production argument forwarding, credential isolation, loopback-only readiness, incomplete/changing scripts and metadata icon failures. The new cases first failed (3 failed / 6 passed), then all 9 passed locally; the actual local launcher verified 18 scripts. [Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md) records the customer outcome and source responsibilities. The backend scenario count remains 19; this does not add provider payment or live shipping evidence. Remote results for the final new commit must be inspected separately.

Actual remote result, verified December 5: [run 47488165301](https://github.com/DongHeeKw/paynship-dh2/actions/runs/47488165301) passed all four jobs for commit `109ffd9f84755121dcb4d30c26815f06d68f53f7`. Logs confirm 738 unit / 18 offline evidence / 14 harness / 9 launcher assertions, 26 browser scenarios, DB/RLS, types/docs and production build passed. Downloaded phase JSON confirms all 19 connected scenarios across six stages, zero skips/flaky results/retries, and successful cleanup.

The backend report is `20261205062144377-b7ca72`, started **2026-12-05 15:21:44 KST**, clean `GitHub Actions` source with SHA-256 `2fc344c30cd0fda83bf8e2ddf662c4fbad803d2babc2bb7da1a55a9dfcb6e9f0`. Verified archive SHA-256 values: backend `986af39a04202a811f3f980f2b306823d26f11fef5af098161e7e551a3651a26`; combined summary `cec8a5d60d58afb631dfd6d55d41a81ca9e773c6d98b8633cb8da5600a0a915a`. They expire December 12. Local archive copies/metadata are under `.tools/verification/backend-harness/github-47488165301/`; the viewer's latest pointer now opens an unchanged copy under `test-results/backend-harness/20261205062144377-b7ca72/`, with the combined summary in `ci-summary/`. Both retain `liveSalesAllowed: false`.

These result paragraphs were written locally after CI and are outside the published fingerprint. The clean temporary publish worktree was removed; main and its in-progress files were preserved. The source preview on port 3002 remains running. No production deployment, payment or shipment occurred.

## Storefront continuity regression run — verified 2026-12-06

[Run 47540827405](https://github.com/DongHeeKw/paynship-dh2/actions/runs/47540827405) passed all four jobs for commit `1b5066a1132943072082fbdd28a307a3a8e018db` on `codex/backend-evidence-20261202`. The change preserves catalog product context at the order and fixes displayed brand product identifiers; [Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md) documents its RED/GREEN and visual checks. Remote logs confirm **747 unit / 18 offline evidence / 14 harness / 9 preview assertions**, **26 browser scenarios**, migration/RLS, types/docs and build passed. Actual backend JSON confirms **19 scenarios across six passed stages**, with zero skips/flaky results/retries and completed cleanup.

Backend run `20261205161844385-f665e3` started **2026-12-06 01:18:44 KST** with clean `GitHub Actions` source SHA-256 `2ea8cfb0ea5bfab6ce436d64242eeade9e674a79a257c32e20627d74c3d26b87`. Verified archive digests: backend `3275331670578eacb8b87b78e4b2c16c26b0ef219a5ec1e9124fb98df95730f4`; summary `54fcdff889320de423bd7097cd744b7e0033b812cc395d7028ba210374a3eecf`; browser `b35e2a50802b3493a2a1ebc8511d0e512441dbaab864de785bdc73064afdbe6f`. Backend and summary expire December 13 KST. The browser artifact contains both desktop/mobile selected-product screenshots; its remote mobile capture was visually inspected.

Archives and checksum metadata are retained under `.tools/verification/backend-harness/github-47540827405/`. The latest report pointer opens an unchanged backend copy at `test-results/backend-harness/20261205161844385-f665e3/`, with the combined summary under `ci-summary/`. Both reports retain `liveSalesAllowed: false`; actual provider payments/refunds, current trade evidence and physical dispatch remain separate requirements. These result paragraphs are local post-run documentation outside the published fingerprint; main was not merged and production was not deployed.

## Report integrity follow-up — 2026-12-06

Expected owner outcome: a report with runner/global teardown errors must not be accepted solely because its scenario counts passed. Before, the evidence validator inspected counts only; after, it also rejects nonempty or malformed runner errors. No application or provider behavior changed.

RED: the new deterministic runner-error regression failed with `Missing expected exception` (1 passed, 1 failed). GREEN: the complete harness integrity suite passed 15 tests after the small pure-validator change. Read `scripts/harness/evidence.test.mjs` first, then `scripts/harness/evidence.mjs`. Learning exercise: compare a report with `errors: []` against one containing a teardown failure.

Type checking and documentation checks passed before this change. Connected backend rehearsal, full application tests, production build, security suite and remote CI: NOT RUN for this follow-up. Earlier remote results do not certify this source change.
