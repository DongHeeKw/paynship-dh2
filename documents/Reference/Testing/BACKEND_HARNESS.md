# Backend harness and visible readiness

Updated 2026-12-04. Owner: `scripts/harness/` and `tests/harness/`. [Specialist prompts](prompts/AGENT_PROMPTS.md) · [Security checks](SECURITY_CHECKS.md) · [Product status](../../Features/STATUS.md).

## Decision: GitHub Actions + Playwright + real local PostgreSQL/Auth

Use the repository's existing GitHub Actions, Vitest and Playwright. Add a connected backend rehearsal and a standalone HTML/JSON readiness report. Jenkins is not required. GitHub already provides the [job dependency graph](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-the-visualization-graph); Playwright supplies [HTTP testing](https://playwright.dev/docs/api-testing), named steps and failure traces. This keeps one repository and one workflow instead of introducing a separate CI server, Java reporting service or paid test platform. CI usage still follows the repository's GitHub plan; no zero-cost guarantee is made.

The new harness uses real PostgreSQL 16 and the official [Supabase Auth 2.199.0 release](https://github.com/supabase/auth/releases/tag/v2.199.0), pinned by archive SHA-256. Local Docker access was unavailable, so the harness runs native disposable services. `verify:setup` extracts Ubuntu PostgreSQL packages into the ignored workspace if system binaries are absent; it does not install a system daemon or change a real database. Linux x64 and Node 24+ are the current supported harness environment. Other systems can use the Ubuntu CI workflow.

## What the owner runs

```bash
# One-time local dependency preparation, then Chromium if absent:
npm run verify:setup
npx playwright install chromium

# One command for the connected backend checks:
npm run verify:backend

# Open the latest evidence dashboard on loopback port 3115:
npm run verify:report
```

Open the printed report URL. Stop the report server with Ctrl+C. Each harness invocation creates fresh fixture accounts and a disposable database, then stops its services and removes its private runtime directory. Reports remain under ignored `test-results/backend-harness/<run-id>/`; `latest.json` points to the latest attempt, including failures. The viewer re-reads that pointer when `/` is opened and redirects to a stable run-specific URL; existing detail links continue to show their original run. Old failed reports are not silently replaced with a successful claim.

No real `.env` files or provider credentials are inherited. The runtime creates its own passwords, encryption key, local Auth keys and local webhook secrets. Source and tests are copied into one snapshot. Application network fetches are confined to the local gateway; the exact synthetic Shopify host is intercepted locally. The checkout protocol simulator also creates a draft before returning a synthetic HTTP 503: the app must hold the request, refuse blind retries and reconcile the existing draft without claiming payment. No real checkout page is opened, and no money, seller purchase, customs declaration or shipment occurs.

## The pipeline a co-owner can inspect

```mermaid
flowchart LR
    A[Policy / unit / security / DB migration / build] --> B[Connected backend rehearsal]
    A --> C[Desktop and mobile / advisory consolidation]
    B --> D[Evidence summary and artifacts]
    C --> D
    B --> E[Real local login and MFA]
    E --> F[Today: reject expired rules and unsupported Mexico]
    F --> G[Historical sample: request to signed delivery]
    G --> H[After sample expiry: late payment and review]
```

The GitHub workflow exposes these jobs and provides manual `workflow_dispatch`. The evidence job runs even when prerequisites fail; failed, cancelled, skipped and missing evidence do not become PASS. Download `backend-readiness` and open the dated folder's `index.html`; each stage links to logs and Playwright's detailed report. `ci-readiness-summary` and the GitHub job summary describe the combined result. `consolidation-browser-evidence` retains the separate storefront/compiler screen checks.

The `verify` job also runs `npm run app:test`: local entry-point routing, environment isolation, stable browser scripts, metadata-icon failures and order-page readiness. These checks use disposable local HTTP fixtures; they do not start a public deployment or replace the connected backend scenarios.

A green engineering workflow does not authorize live sales. The report always states that this harness cannot certify legal rules, provider contracts or physical operations. There is no deployment job. Editing this workflow locally does not run it on GitHub: a new pushed commit is required. Do not cite an older successful workflow as evidence for these changes.

## Exactly what is real and what is simulated

| Component | Evidence in this harness | Limit |
|---|---|---|
| App API / middleware | Actual Next.js routes over HTTP | Development mode; production Redis/CSP/WAF is separate |
| PostgreSQL / Prisma | Actual fresh schema, migration, restricted role, RLS smoke, transactions and ciphertext | No production DB, backup restore or distributed load test |
| Customer login | Real browser form, official local Auth password/session verification | Hosted email confirmation/recovery and social OAuth unverified |
| Operator | DB flag + server role + real Auth TOTP/AAL2 | Hosted administrator operation is separate |
| Product / recipient evidence | Explicit fictional fixture, exact allowed URL format | No seller feed, authenticity, stock or real customs approval |
| Payment | Real app checkout/verification/webhook code; local Shopify protocol simulator | No Shopify sandbox or live checkout/settlement/refund verified |
| HOME_HUB | Real persisted operator state transitions | No physical receiving, inspection, packing or dispatch |
| Carrier | Real signature/event validation against synthetic messages | No contracted provider adapter or actual tracking event |
| Support | Real owned API and encrypted storage | Refund automation is not implemented |
| Consolidation | Existing pure compiler and separate preview CI | Intake, consent persistence and live booking remain missing |

## Today and the historical rehearsal must remain separate

The source's **internal** policy-review deadline is `2026-11-11T00:00:00.000Z`. This is not a claim that a law expires on that date. Under today's clock, the app correctly blocks issuing payable quotes until the required policy review is completed. The harness asserts that rejection; it does not update the deadline.

The successful downstream exercise uses an explicitly labelled **October 18, 2026 test clock**, fictional evidence URLs under `.invalid`, synthetic money/HS/origin values and a fixture creation timestamp in the disposable database. Only the snapshot process clock and a fixture-only insert trigger in that disposable database change. PostgreSQL uses UTC; the production timestamp schema and checks remain intact. Production source policy dates and historical paid records are untouched. A final stage restarts only the isolated app at **October 20, 2026**, retaining the original database quote, expiry and synthetic provider draft. It verifies rejection of expired checkout, a late paid event staying ON_HOLD, refusal of changed paid amounts and recovery after fresh same-amount review. Host and production policy dates are unchanged. Local Auth continues using its real wall clock. The expiry assertion locally signs a clearly labelled expired-token fixture and verifies real Auth rejects it; it is not evidence of natural session aging. Browser sign-out and refresh-token revocation are exercised against real Auth. Already-issued access tokens are not claimed to be immediately revoked. The historical journey proves mechanics under those inputs; it is not a current eligible route.

Texas is represented by an Austin address. Beijing, Austin, New York, Fukuoka and Osaka use one fictional notebook each. Additional US fixtures cover checkout/cancellation races and late payment. Mexico City is a negative intake case because MX is outside `LAUNCH_DESTINATIONS`. These samples do not cover every city, state tax treatment, category, importer or parcel. All Korean products cannot be certified by this small test set; the service also deliberately excludes several product categories.

## Coverage inventory and evidence owners

| Backend responsibility | Connected checks | Still separate / not proven | Specialist |
|---|---|---|---|
| Login/session | Guest denial, wrong password, unconfirmed account, real browser sign-in/sign-out, session refresh/revocation, expired-token fixture rejection | Password recovery, natural session aging/cross-device access-token expiry, email delivery, Google/Apple/Naver | Identity |
| Authorization | Customer cannot gain admin through metadata; password-only operator denied; TOTP accepted; foreign order denied | Hosted account/role audit | Identity / data |
| Delivery and privacy | Real profile API and ciphertext in PostgreSQL | Retention/deletion operations and key recovery | Data |
| Country confirmation | Authenticated address change after order review; stale-country rejection with quota rollback; confirmed retry preserves the accepted snapshot | Hosted IP accuracy and full-address revision checks | Data / reliability |
| Intake | Exact URL, invalid URL rejection, concurrent idempotent submit, conflicting retry, owned request | Full live seller extraction/stock and all quotas under load | Product / data |
| Quote/customs | Exact synthetic totals, stale evidence/version rejection, today's policy block, MX refusal | Current per-SKU importer/DDP/carrier evidence and Golden Tests | Trade |
| Payments | Stored draft, provider lookup contract, signed event, wrong amount/signature, duplicate event, immutable paid quote, failed-response hold and exact-draft reconciliation, overlapping checkout/cancellation, concurrent signed callbacks, late-payment holds and same-amount review | Actual provider schema/configuration, sandbox payment/refund/settlement | Payments |
| Fulfillment | Payment precedes transitions, CN tracking authorization, signed matching events, timestamp/replay/order handling | Physical trial, carrier contract, rate evidence, booking | Fulfillment |
| Consolidation | Existing CI compiler tests / browser fixture | Joined intake → consent → booking chain | Fulfillment |
| Cancellation/support | Pre-payment cancellation; paid cancellation rejected; owned encrypted support | Executed refund/dispute and customer service operations | Reliability |
| Operations/security | Migration/RLS smoke, CSRF/body limits, private-cache and retired-API checks, MFA super-admin maintenance/payment switches with audit records, isolated local services | Production Redis/WAF, monitoring, restore, recovery, load, reseller end-to-end | Data / reliability |

Existing unit/fixture checks remain useful and run in CI; they are not relabelled as full integration. A provider mock is not removed just to hide that an integration is absent. Instead the evidence label and remaining provider test are explicit.

## Suggested co-owner demonstration

1. Open the latest report and state its commit, snapshot fingerprint and execution time. Uncommitted source is labelled.
2. Show real login/MFA and real database/ownership checks.
3. Show today’s quote refusal and Mexico's intake refusal. Explain that the software is protecting the business from missing evidence.
4. Open one historical journey's named Playwright steps: request → quote → simulated payment → recorded HOME_HUB states → signed sample delivery → support.
5. End with the missing evidence and a narrow pilot proposal: one exact SKU, one destination/carrier route, then an authorized physical/test-payment exercise. Do not promise every Korean product or all six locations.

Before a real pilot, obtain current SKU/customs/importer evidence, provider sandbox results, approved carrier/rates, a HOME_HUB handling trial, support/refund procedures and deployment-specific security/operations checks. These are concrete evidence tasks, not something a green unit-test count substitutes for.

## Maintenance and verification

The reusable [specialist prompts](prompts/AGENT_PROMPTS.md) assign identity, payments, data/security, trade/product, fulfillment and reliability responsibilities. Each response must identify evidence level and actual commands, with PASS/FAIL/NOT RUN/BLOCKED. The owner does not need to review TypeScript or manually track hundreds of assertions.

```bash
npm run verify:harness
npm run verify:backend
npm run type-check
npm run test:ci
npm run build
npm run docs:check
```

The report stores a source fingerprint, commit, dirty state, stage outcomes, duration and links. Public artifacts contain only disposable sample data, but failure traces may contain local test session tokens; artifacts expire after seven days in CI. The private generated config and database are not uploaded. No real credentials or customer data should ever be placed in harness fixtures.

Actual RED/GREEN runs, fixes and remaining verification are recorded in [Step 6](../../2027/LEARNING_STEP_06_BACKEND_HARNESS.md).

The local response gate holds exactly one synthetic checkout response after draft creation, releases it explicitly, and fails after ten seconds if unreleased. This establishes the race ordering without arbitrary sleeps. It is controlled only through the private harness gateway; no production API gains a delay/clock bypass. The expiry stage is required for a passing report, and cleanup still runs after failures.

Report integrity follow-up (2026-12-06): passing scenario counts are insufficient when the Playwright JSON contains runner-level errors (for example global teardown failure). The evidence validator rejects nonempty or malformed `errors`; an absent field remains compatible with older evidence.
