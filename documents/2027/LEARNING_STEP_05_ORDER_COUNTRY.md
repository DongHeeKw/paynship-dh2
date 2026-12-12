# Step 5 — choose the destination at the order

## Public-site diagnosis and submission consistency — 2026-12-06

Expected result: customers browse products without choosing a country. The order suggests a trusted network country when available, prefers the saved address/explicit choice, and lets the customer correct it. If the saved country changes after that review, the server must ask for renewed review instead of silently creating an order for a different country.

The owner supplied `https://paynship-ochre.vercel.app/`. Direct Chromium inspection reproduced “Choose your destination” on both `/` and `/products`; this checkout's port 3002 has neither browsing selector. Remote `main` was `4457b8d` with a successful Vercel status; the removal was only on the separate CI branch. The public-site issue cannot be called fixed until its actual hosted pages are checked after publication.

Added optional `expectedDestination` to submission as a concurrency comparison, never a country override. The order always sends the displayed country. `requireExpectedDestination` checks it inside the same Serializable transaction that reads the owned profile and creates its encrypted snapshot. A mismatch returns 409 and rolls back quota writes. Exact accepted retries return the original request even after an address update; changing the expectation with an accepted idempotency key fails. Existing clients without this field retain server-profile behavior. This checks country, not every address field.

RED: four new service/form/preview assertions failed (35 existing passed). GREEN: all 39 focused assertions passed. Extending the preview assertion found its retry hash included the current profile country; after correcting a test fixture that initially included stored-only fields, the replay failed for that actual mismatch. The preview now hashes submission fields and returns the existing request before consulting the changed profile, matching production retry behavior. A new connected `@current` scenario uses actual Auth, HTTP routes and PostgreSQL to verify stale-country rejection, quota rollback, corrected submission, immutable accepted snapshot and conflicting retry. Final execution results and hosted-site status are recorded below once run.

Lesson: a clean browsing screen needs both correct order boundaries and deployment evidence. A branch push is not proof of what the customer sees.

Updated 2026-11-29 (Asia/Seoul). Related: [MD research and assortment proposal](MD_REFERENCE_RESEARCH_AND_ASSORTMENT.md), [storefront owner](../../features/storefront/README.md).

## Expected customer result

Customers can paste a link or browse Discover Korea without a “Ship to” dropdown. Opening the common order draft suggests a country when reliable network metadata or their saved address is available. Otherwise the required country selector starts empty. Customers can change it before submitting. IP location never establishes the delivery address, import eligibility or shipping cost.

## Before / after

| Before | Now |
|---|---|
| Home and Discover both asked for destination | Destination appears at `/purchase` only |
| Country choice competed with discovery | Product/category navigation stays focused on merchandise |
| No network suggestion | A configured trusted edge can supply a country-only hint |
| Changing the product could replace destination | Both URL and card handoff preserve an existing same-tab order choice |

Priority is **explicit order choice → saved delivery address → network suggestion → empty**. Clearing the selector while editing counts as an intentional edit. A late profile response cannot overwrite that edit. On reload, an empty stored draft can receive a fresh suggestion. Automatic suggestions remain transient until the customer changes the country or proceeds to sign in. An explicit country persists in the existing bounded, same-tab draft; this adds no new country cookie or database column.

For signed-in customers, the selected country must still match their saved delivery profile before submitting. The API continues deriving the destination from the authenticated profile. Changing this selector does not silently rewrite the address or weaken server validation.

## Small responsibilities

- [order-country.ts](../../lib/purchases/order-country.ts): pure trusted-header selection and destination precedence.
- [purchase page](../../app/purchase/page.tsx): request-specific server headers; dynamic rendering prevents a statically shared suggestion.
- [PurchaseForm](../../components/purchases/PurchaseForm.tsx): base customer draft stays separate from derived suggestions and profile state.
- [ProductRequestFields](../../components/purchases/ProductRequestFields.tsx): labelled required selector and accessible explanation.
- [URL intake](../../components/purchases/UrlIntake.tsx) and [product handoff](../../features/storefront/products/useProductDraft.ts): product selection preserves an existing order country.

This change uses no model, browser GPS permission, locale/timezone guess or third-party IP lookup. It does not fetch or store the customer's raw IP.

## Provider configuration and honest fallback

[Vercel request headers](https://vercel.com/docs/headers/request-headers#x-vercel-ip-country) document the country header. It is accepted by default only when the server's `VERCEL=1` deployment flag is present. Only launch country codes VN/TH/PH/ID/CN/JP/US are accepted as suggestions. Unsupported, missing, lowercase, multiple or special values produce no suggestion. A visitor in Korea therefore selects their actual destination at the order.

`PAYNSHIP_COUNTRY_PROVIDER=none` disables hints. Explicit `cloudflare` opt-in accepts `cf-ipcountry` only under the operator's trusted-proxy deployment contract: restrict direct origin access and have Cloudflare supply the header. See [Cloudflare country lookup](https://developers.cloudflare.com/network/ip-geolocation/) and [header semantics](https://developers.cloudflare.com/fundamentals/reference/http-headers/). The application cannot prove that network topology from a header alone. Do not enable the option on a publicly reachable direct origin. A typo fails closed. No real environment or deployment was changed here.

Unconfigured local/sample servers ignore even forged provider headers and leave selection to the order form. Real Vercel/Cloudflare location accuracy is **NOT VERIFIED** in this local task. VPNs and travel can make network location different from the destination; suggestions remain editable. No approval or shipping promise follows from them.

## TDD and actual verification

The customer behavior and regression tests were written before implementation. First RED: three files failed, with four failed assertions/four passing assertions plus the missing pure-module import. A separate product-handoff RED showed one failure/one pass for preserving the existing choice. Logs are local ignored artifacts under `.tools/verification/order-country/`.

GREEN introduced the pure functions, server wiring and derived form state; the focused suite passed 25 assertions before adding two request-isolation tests and the sign-in continuation regression. The full suite then passed **735 tests in 81 files**. This includes existing ownership, encryption, URL, evidence expiry and signed-provider regressions; it does not establish production integration.

| Check | Actual result |
|---|---|
| `npm run test:ci` | PASS — 735 / 81 files |
| `npm run type-check` | PASS |
| `npm run lint` | PASS — zero errors; existing unused directive warning in `lib/admin/cache.ts` |
| `npm run build` | PASS — exit 0; `/purchase` dynamically rendered |
| Desktop/mobile Playwright | PASS — 26 commerce/discovery/consolidation scenarios, 2.4 minutes, exit 0 |
| Existing fee/variant and keyboard handoff browser regressions | PASS — 4 desktop/mobile scenarios, 20.8 seconds, exit 0 |
| `npm run docs:check` / `git diff --check` | PASS |
| `npm run product:evidence:test` | PASS — both offline fixture files |
| Remote GitHub CI, live edge geolocation, authenticated provider integration, DB/RLS smoke, ZAP | NOT RUN for this change |

Actual browser verification imported the canonical CI Playwright config through an ignored local config at `.tools/verification/order-country/browser.playwright.config.ts`, changing only the base URL/output location and disabling its server launcher. It used the refreshed isolated `npm start app` service on port 3002, with the normal desktop/mobile projects and assertions. Routes were warmed before the run; all 26 scenarios passed in one run without retries. The existing fee/variant and keyboard handoff journeys then passed separately using `public.playwright.config.ts` with `--grep 'approved service fee|category dropdown'` (four scenarios). This is local evidence, not a remote Actions result.

Refreshed and visually reviewed: [desktop merchandise](assets/screenshots/discover-merchandise-desktop.png) and [mobile merchandise](assets/screenshots/discover-merchandise-mobile.png). The two original approved consolidation/HOME_HUB PNGs retain their original Git blob hashes.

Try it: open `/products`, request a notebook, choose Japan at the order, return to products and request another item. The exact product changes and Japan remains selected. A new local browser session starts with no country suggestion.

Run locally:

```bash
npx vitest run lib/purchases/__tests__/order-country.test.ts components/purchases/__tests__/order-country.test.tsx app/purchase/__tests__/country.test.tsx features/storefront/products/__tests__/product-draft.test.tsx components/site/__tests__/tab-roles.test.tsx
npm run type-check
npm run test:ci
npm run build
npm run docs:check
npx playwright test --config scripts/ci/consolidation.playwright.config.ts
```

The canonical browser command starts an isolated development server with synthetic preview data. `npm start app` refreshes the separate local interactive sample on port 3002; neither command deploys production. Do not concurrently run multiple browser suites against a compiling dev server.

## Lesson

An inferred suggestion and a customer decision are different kinds of state. Keeping them separate lets better evidence arrive without overwriting the customer's work. Moving country selection later reduces browsing friction, while leaving shipping/address checks where they can use the actual order.

## Follow-up: reported browsing dropdown — 2026-12-05

Expected result remains merchandise and category selection on Discover Korea, with the destination requested only at the order. Inspection found that the current `ProductCatalog` already omits the destination control. This checkout's port 3002 preview was stopped, while port 3000 belonged to a separate older checkout. The exact URL of the owner's reported screen was not supplied, so that screen's origin is not confirmed.

Started this checkout with `PAYNSHIP_NO_OPEN=1 npm start app` and verified `http://127.0.0.1:3002/products`. The launcher preserved existing fictional SQLite changes, used a fresh source snapshot and checked 15 browser scripts. No other checkout or deployment was changed. Corrected outdated README wording that still described browsing-level destination and search fields, and documented how to refresh the local preview.

Actual verification: all **28 existing focused country/tab-role assertions** passed; all **8 existing Discover Korea desktop/mobile scenarios** passed against the running port 3002 preview, without retries. The tests checked merchandise visibility, absent browsing destination input, category navigation and exact-product handoff; a manually selected Japan destination persisted when requesting another product. Desktop/mobile screenshots were visually inspected. `npm run docs:check` and `git diff --check` passed. Logs/screenshots are ignored artifacts under `.tools/verification/discover-destination-20261205/`.

This was a local runtime refresh and documentation correction, not a new application implementation: no new failing-source regression, build, full backend run or production deployment is claimed. The existing source behavior already passed its regressions before the refresh. Lesson: source-code checks and the browser's running checkout are separate; verify the exact served URL before redesigning an already-correct component.

## Follow-up: direct Discover preview and ready order entry — 2026-12-05

Expected result: one command refreshes this checkout and opens Discover Korea directly; clicking Request reaches an order page that the launcher has already compiled and verified. The default home remains Paste a Link, and country selection stays at the order.

RED: `npm run app:test` produced **3 failures / 6 passes**. The old launcher rejected `app discover`, the readiness page set omitted `/purchase`, and a fixture order page returning HTTP 500 was never checked. GREEN: `appCommand` now accepts exactly the optional `discover` selector and returns the fixed local `/products` URL. `start.mjs` prints the Discover link and constructs the workspace link from the origin. `warmPreviewServer` includes `/purchase` and checks its scripts under the existing bounds/retries. Production argument forwarding, loopback restrictions and credential isolation remain covered by the same suite.

All **9 launcher/isolation/readiness checks** and type checking passed. `PAYNSHIP_NO_OPEN=1 npm start app discover` then started the actual preview successfully, preserving fictional data and verifying **18 complete browser scripts**. It printed the correct `/products` and `/dev/workspace` URLs. All **8 existing desktop/mobile discovery scenarios** passed against that refreshed preview without retries, including the request/destination handoff. Documentation and diff checks passed. Logs are under `.tools/verification/discover-entry-20261205/`. Remote CI for the final commit is separate evidence. No desktop-browser auto-open is claimed because this validation explicitly disabled it.

The existing GitHub `verify` job now runs `npm run app:test`, so the new behavior and the previous icon/credential guards are checked on subsequent pushes. Earlier remote CI records do not certify this changed launcher.

Actual remote verification: commit `109ffd9f84755121dcb4d30c26815f06d68f53f7` on `codex/backend-evidence-20261202` passed all four jobs in [GitHub run 47488165301](https://github.com/DongHeeKw/paynship-dh2/actions/runs/47488165301). That exact source passed 9 launcher checks, 738 unit assertions, 18 offline evidence assertions, 14 harness checks, 26 browser scenarios and 19 connected scenarios, plus DB migration/RLS, types, docs and build. The actual backend/summary artifacts were downloaded, checksum-verified and inspected; [Step 6](LEARNING_STEP_06_BACKEND_HARNESS.md) records their provenance. This result paragraph was added locally after the run and is outside its source fingerprint. Main was not merged and production was not deployed.

## Follow-up: keep the selected product visible — 2026-12-05

Expected result: after choosing a Discover product, the order shows its local photo, name, seller and option guidance while the customer chooses a country. A pasted link to the same listing has the same context. Editing the link must update/remove the summary, without resetting the customer's quantity, options or destination. No catalog reference should be presented as current stock, an approved price or a confirmed SKU.

Before: the order said “Start with a link” after a customer had already chosen a find, with no product summary. After: “Make it yours” introduces a compact summary above the existing editable fields. `features/storefront/catalog/reference.ts` owns pure canonical listing matching; `SelectedProduct.tsx` and its CSS module own the presentation. The existing form passes its current source URL. No storage schema, API request, quote or country precedence changed.

RED: the new matcher suite could not load its missing module; the form integration assertion failed because no “Selected product” region existed. GREEN: four matching assertions and the form integration assertion passed, covering all eight existing references, seller/product/artist/variant differences, URL validation and stale-context removal. Six existing country-form assertions also passed. The actual old preview was captured before the change under `.tools/verification/product-continuity-20261205/before-order-desktop.png`.

Inspection also found a visible identifier bug: supported brand detail pages reported `detail.html` as their product ID. Four added rom&nd / ROUND LAB / wiggle wiggle assertions failed (4 failed / 7 passed). The minimal parser fix reads the `product_no` already validated by the shared URL policy; unrelated hosts and URL security rules are unchanged. The full suite then passed **747 assertions across 83 files**, and type checking passed. Browser, build and final remote results are recorded after execution.

Local validation: production build passed (existing unused ESLint directive warning in `lib/admin/cache.ts`); the refreshed preview passed all **26 desktop/mobile commerce, discovery and consolidation scenarios**, without retries, in 4.1 minutes. The extended handoff scenario checks the selected photo/name/seller, country preservation across product changes and page overflow, and captures `selected-product-order.png` for desktop/mobile. Both captures were visually inspected. Logs and screenshots remain under `.tools/verification/product-continuity-20261205/`; original approved generated PNGs were not changed. Final remote CI must verify the committed source separately.

December 6 follow-through: all **4 existing fee-calculation / keyboard product-handoff browser scenarios** passed without retries (21 seconds). Manual browser checks at **375 / 768 / 1024 / 1440px** confirmed loaded local photos, no page overflow and no JavaScript errors; narrow-phone and tablet summary captures were visually inspected. Documentation/diff checks passed. These checks use the isolated local preview, with no real authentication or financial transaction.

Actual GitHub verification, December 6: published commit `1b5066a1132943072082fbdd28a307a3a8e018db` passed all four jobs in [run 47540827405](https://github.com/DongHeeKw/paynship-dh2/actions/runs/47540827405). Remote results: **747 unit assertions / 83 files, 18 offline product-evidence assertions, 14 harness assertions, 9 preview assertions, 26 browser scenarios and 19 connected backend scenarios**, plus type checking, docs, DB migration/RLS and production build. Downloaded all three evidence archives, verified their published SHA-256 digests and inspected the actual selected-product mobile screenshot. The browser archive contains screenshots; its hidden `.last-run.json` is not uploaded, so the 26-test pass is established by the completed GitHub job log. The backend phase JSON confirms zero skips, flaky results or retries. [Step 6](LEARNING_STEP_06_BACKEND_HARNESS.md) records the exact backend snapshot and archive digests. This paragraph was added locally after execution and is outside the published source fingerprint. Production was not deployed.

Lesson: preserve the customer's context from the actual current input, rather than copying untrusted display metadata into a persistent draft. A matching catalog photo provides continuity; it does not prove exact options, current price, stock or import eligibility.
