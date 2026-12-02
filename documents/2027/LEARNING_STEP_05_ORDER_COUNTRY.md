# Step 5 — choose the destination at the order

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
