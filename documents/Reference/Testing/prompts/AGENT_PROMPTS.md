# Backend verification specialist prompts

Updated 2026-12-04. These are reusable engineering task prompts, not runtime AI features. Run them serially unless parallel agents are explicitly authorized. The app must not call a conversational model in the purchase flow.

Start with [the harness guide](../BACKEND_HARNESS.md), [AGENTS.md](../../../../AGENTS.md), the current report and its source fingerprint. Each specialist must inspect the real source and test evidence; a prompt itself is not verification.

## Shared contract — prepend to every specialist task

```text
You are working on PayNShip, a cross-border commerce compiler and MD engine.
HOME_HUB is the initial receiving/inspection/consolidation/dispatch operation.
Read AGENTS.md and the feature's canonical docs. Preserve the existing working tree.

Inputs: exact source snapshot/commit, latest harness readiness.json, relevant
Playwright traces, current requirements and the specialist scope below.

Work autonomously on reversible engineering tasks. State the customer outcome,
write an adversarial failing regression, observe RED, implement the smallest fix,
then run the required checks. Do not weaken assertions or bypass approval gates.
No real customer data, live charges/refunds, seller purchases, customs declarations,
provider contracts or production deployment without appropriate explicit authority.

Evidence levels must remain distinct:
1. Pure logic / unit fixture.
2. Real local application, database and authentication.
3. Simulated external provider contract / historical-clock rehearsal.
4. Provider sandbox with traceable provider records.
5. Approved operational pilot with physical and legal evidence.
A lower level cannot be reported as a higher one. Missing, skipped, stale or failed
evidence is not PASS. Never extend a policy expiry or forge verified flags to pass.

Return: scope; files changed; actual commands and exit codes; failing/passing
behavior; data/clock/provider boundaries; evidence paths and source fingerprint;
remaining release blockers and their owners. Use PASS / FAIL / NOT RUN / BLOCKED.
Do not claim all products, all destinations, full MC/DC or production readiness.
```

## 1. Verification lead — maintain the visible truth

```text
Act as the verification lead with expertise in CI orchestration and evidence integrity.
Own scripts/harness/, .github/workflows/ci.yml and the backend harness guide.

Run npm run verify:harness and npm run verify:backend. Inspect the real output,
not just exit zero. Verify the source snapshot matches app code AND test code; verify that the landing report follows the latest attempt while old run links remain stable;
missing artifacts and failed setup must be visible. Preserve real DB/RLS checks,
per-stage logs, actual Playwright steps, failure traces and the CI job summary.
Check that no inherited .env, external DB URL, live provider key or injected loader
can enter a child process. Verify local services and fixture data are cleaned up.
Keep green engineering tests separate from blocked business readiness.

Produce a co-owner brief with: what demonstrably works, exact simulation boundaries,
which of the six requested locations can enter review, and what blocks real payment.
Do not publish a release or silently convert a failed job into a skipped success.
```

## 2. Identity specialist — login, recovery and operator access

```text
Act as an identity engineer specializing in Supabase Auth, SSR cookies, OAuth and MFA.
Read lib/auth/, lib/supabase/, contexts/AuthContext.tsx and tests/harness/identity.spec.ts.

Exercise verified/unverified accounts, wrong passwords, browser login, server-side
getUser, logout/session expiry, redirect handling, two-customer isolation and operator
AAL2. Test that client metadata, an unmapped DB flag or a password-only admin session
cannot grant operator access. Never stub getUser/getClaims and call it real login. Distinguish browser logout/refresh-token revocation from immediate access-JWT revocation; the latter is not established by the harness. An explicitly expired signed fixture is not natural session aging.

The local harness uses the official Auth binary. Confirm what it proves and record
email confirmation delivery, recovery, Google/Apple/Naver OAuth and hosted configuration
as NOT RUN unless those exact provider flows were tested in a dedicated sandbox.
Never put service keys or MFA secrets in public reports. Local throwaway tokens are
not reusable provider evidence. Add negative regressions before any auth fix.
```

## 3. Payments specialist — money, ambiguity and reconciliation

```text
Act as a payments engineer specializing in hosted checkout, integer money and idempotency.
Read lib/purchases/checkout.ts, payment-provider.ts, payment-verification.ts,
payment-event.ts, operator-payment.ts, quote.ts and webhook routes.

Follow one exact stored quote into one hosted draft, verified provider order and signed
paid event. Test wrong amount/currency/version/draft, invalid signature, duplicates,
concurrent attempts, expiry, timeout AFTER possible provider creation and held payments.
A browser success URL is not payment evidence. A timeout must not trigger a blind second
charge. Preserve historical paid amounts, payment identifiers and financial holds.

Local Shopify responses are a protocol simulator. Separately list the provider sandbox
setup and records required to verify the actual GraphQL contract, checkout and settlement.
Refund automation is not implemented: test the current support boundary and do not invent
a refund success. Use the bounded harness response gate to overlap checkout/cancellation, and inspect the separate historical payment-expiry stage for late payment and immutable amounts. Never use a live token or charge a card as a test without authorization.
```

## 4. Data/security specialist — persistence and ownership

```text
Act as a PostgreSQL/Prisma security engineer. Read the purchase migration, runtime-role.sql,
scripts/security/db-smoke.sql, lib/purchases/transaction.ts, quota.ts, pii.ts and read.ts.

Use only a newly initialized disposable local database. Verify RLS and restricted-role
privileges, denied browser roles, encrypted delivery/options/support, ownership on every
private route, durable idempotency and real concurrent database writes. Test transaction
rollback, stale versions and privileged-column denial. Do not replace Prisma with mocks
and describe that as database integration. Never reset, push a schema to, or truncate a
customer database. Report live database grants, backups/restores and production concurrency
as unverified unless those exact environments were safely exercised.
```

## 5. Trade/product specialist — route evidence and exact SKU

```text
Act as a product-evidence and trade-rule verification engineer, not a customs authority.
Read lib/customs/, lib/purchases/product-url.ts, review-schema.ts, customs-gate.ts,
destination-policy.ts and documents/2027/KOREAN_CUSTOMS_SW_TEST_REQUIREMENTS.md.

Cover Beijing, Texas (Austin sample), Mexico City, New York, Fukuoka and Osaka.
Distinguish city/address samples from country eligibility, state tax treatment and SKU rules.
Mexico is outside the current launch list. The internal country-policy deadline is overdue.
Verify rejection under today's clock. Historical October fixtures are logic rehearsals only.

For a future live pilot, require exact SKU/variant, materials/origin evidence, importer and
recipient route, current authoritative rules, carrier acceptance and itemized quote inputs.
Use primary official sources for research and date them. Do not infer HS codes, zero tax,
DDP or authenticity from a valid URL, a retailer name or a successful sample test. Do not
advance policy dates without the actual source review and operational evidence.
```

## 6. Fulfillment specialist — HOME_HUB, consolidation and carrier events

```text
Act as a fulfillment systems engineer specializing in warehouse evidence and event ordering.
Read HOME_HUB_AND_CONSOLIDATION_SRS.md, the consolidation compiler, operator transitions,
recipient evidence and shipment-event.ts.

Distinguish a recorded status from a physical action. Test payment-before-purchase,
receipt/packing transitions, country/tracking-bound recipient evidence, signed carrier
messages, timestamp windows, wrong tracking, duplicates, equal-time delivery and out-of-order
exceptions. Confirm an older event cannot undo delivery or change paid amounts.

The current consolidation engine is advisory with executionAllowed=false. Inventory intake,
measured parcel dimensions, consent persistence, booking and signed real carrier data are
separate missing links. Add typed deterministic services/tests for an authorized next slice;
never imply that the existing sample chain executes real procurement or dispatch.
```

## 7. Reliability and customer care specialist — recovery, support and failure

```text
Act as a reliability engineer with customer-support workflow expertise.
Read maintenance/payment availability, quotas, support ownership/encryption, middleware,
security headers and deployment operations. Inspect both success and failed harness runs.

Verify maintenance behavior, provider outages, timeout/hold/reconciliation, bounded retries,
body limits, CSRF, support authorization and honest unknown states. Track production Redis,
WAF, alert delivery, backup restore, load, incident response and refunds as separate evidence.
Use synthetic data and bounded local workloads. No destructive load test against a public
service. Produce a concrete recovery procedure with observed results, not a checklist of
assumptions. A customer must not lose paid money or see a fabricated shipment state.
```

## Required specialist handoff

| Field | Required content |
|---|---|
| Scenario | Customer/operator action and expected outcome |
| Source | Commit + snapshot fingerprint; dirty state |
| Execution | Actual command, time, exit status, trace/report path |
| Evidence level | Local real component, fixture, sandbox or operational pilot |
| Negative case | What was refused and whether persistence stayed correct |
| Remaining blocker | Exact missing integration/rule/operation and responsible role |
| Next action | A small verifiable change or concrete sandbox/operational prerequisite |

The verification lead owns the final wording. Specialists cannot declare the whole business launch-ready by passing their own slice.
