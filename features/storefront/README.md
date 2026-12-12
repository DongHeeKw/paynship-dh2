# Product browsing

> **2027 MD 확장 목표 (부분 구현):** [통합 SRS](../../documents/2027/INTEGRATED_SRS.md) · [상세 실행 순서](../../documents/2027/AGENT_IMPLEMENTATION_PLAN.md). 현재는 기존 8개 참조 상품(페이지당 4개, 상품 보유 카테고리 5개)이 있습니다. 목표는 근거 기반 MD 큐레이션, SKU/옵션별 가격·원산지·판매가능 국가·검증시간 관리, 한국 한정판과 공식 정품 세일 의류 후보의 국가별 총 도착원가 비교입니다. 미국/중국에 싸다는 주장, 세관 승인 및 배송 가능 표시는 실제 검증 없이는 금지합니다.

Owner: `catalog/` contains eight product references, category policy and pure filtering/pagination; `products/` presents them. Route: `/products`. Shared purchasing and fee logic stays in `lib/purchases/`.

Eight seller references cover beauty, stationery, home, accessories and K-pop. Four products appear per page. A labelled native category select filters before pagination; category/page live in the URL and survive reload/history. Seller photos are local, attributed through each listing and `catalog/references.json`; no invented prices, stock or customs approval. `catalog/collection-evidence.json` retains dated collection provenance. Check dates belong to the individual evidence record and are not refreshed by a code deployment.

Selecting a product saves the exact listing, category, quantity, product-name options and any existing order country to the bounded same-tab intake draft. The public request form performs its own URL and category checks. All eight links have regression coverage against the server URL policy, including precise Cafe24 product identifiers and Korean KRW Weverse URLs. Cosmetic ingredients, fragile packaging and light-stick batteries still require review.

The restored cream/blue/coral customer shell also applies to request, address and account pages, following the owner's explicit 2026-11-23 screen-design correction. The separate consolidation preview remains white/orange. Paste a Link is the first entry and Discover Korea the second. The [welcome scene](../../components/home/README.md) is separate from product browsing. Canonical fee policy: [pricing](../../documents/Features/Pricing/Spec.md).

Validation: catalog tests cover pagination/filter boundaries and link compatibility; `e2e/public-journey.spec.ts` covers loaded photographs, keyboard selection, browser history, draft handoff and responsive layouts.

## Distinct tab roles — 2026-11-24

Discover Korea (`/products`) owns MD merchandise and compact category selection. It has no search, destination or URL field, or prompt to start with a product link. The separate Paste a Link home (`/`) owns customer URL entry and the original parcel welcome. Category/pagination/history remain bookmarkable. Retired `q` parameters are ignored and removed by category/page navigation so an invisible filter cannot hide merchandise. `products/useProductDraft.ts` carries the exact listing/category/name/quantity/destination into the common `/purchase` review form, where the source URL is prefilled. Existing seller photos, source dates and product actions are preserved. The third tab, How It Works, combines buying, costs, shipping, returns and questions. The cream/blue/coral customer shell remains. [Main-home learning guide](../../documents/2027/LEARNING_STEP_03_MAIN_COMMERCE_HOME.md).

## Owner correction: merchandise first — 2026-11-24

The owner rejected the added directory and explicitly removed search, “Shop by category” and “Brands & stores.” Their components, artwork, CSS and store dataset were removed. Discover Korea opens directly on the existing product grid. The compact native category dropdown retains the five shelves that have merchandise; retired directory-only Clothing/Books bookmarks fall back to All finds.

The rendered [Delivered Korea](https://www.delivered.co.kr/ko) page includes actual store-specific merchandise shelves; [JD Global](https://global.jd.com/) uses compact navigation and image-led promotional blocks. These are layout references, not product feeds or a license to duplicate promotional claims. No live catalog, new store purchasing support, prices or customs approvals were added.

`e2e/store-discovery.spec.ts` now guards the removal, first-viewport product visibility and retired bookmarks. Mobile heading/toolbar spacing is compact enough to show the first photograph on a shorter phone screen; the existing palette and controls remain. [Research, correction and actual checks](../../documents/2027/LEARNING_STEP_04_STORE_DISCOVERY.md).

## Order country and merchandise research — 2026-11-29

Both browsing tabs now omit destination controls. `/purchase` derives an editable suggestion from trusted provider country metadata, with an explicit order choice and saved address taking priority. Unknown/unsupported network countries require manual order selection. Unconfigured local servers ignore provider headers. This affects neither API address validation nor import eligibility. [Configuration, tests and learning notes](../../documents/2027/LEARNING_STEP_05_ORDER_COUNTRY.md).

[The detailed MD comparison](../../documents/2027/MD_REFERENCE_RESEARCH_AND_ASSORTMENT.md) records the eight-item audit, Delivered Korea/JD observations, candidate sources, a proposed 24-SKU pilot and separate product-type/brand/seller/collection fields. It adds no new inventory, price feed, partner or ranking algorithm. The next catalog work should implement evidenced merchandise rather than restore the rejected directory or a tag wall.

## Product context at the order — 2026-12-05

`products/SelectedProduct.tsx` keeps the current find's local seller photo, name, seller and option note visible above the shared order fields. The heading now says “Make it yours” for both pasted links and merchandise selections. `catalog/reference.ts` derives this display from the current supported URL, matching the complete canonical listing rather than a bare product number. Tracking fragments and supported YES24 spelling variations can match; different sellers, listing IDs, artist paths or retained variant identifiers cannot borrow another item's photo. Unknown links show the ordinary URL form, and editing the source updates or removes the summary immediately.

This is dated catalog context, not fresh stock/price, a selected SKU or import approval. Existing option warnings remain visible; the customer still confirms exact options and destination. No new draft fields, image URLs from browser storage, private API calls or live seller requests were added. The summary never changes quantity/options/country. The shared brand-link parser now displays `product_no` rather than `detail.html` as the product ID. [TDD and actual checks](../../documents/2027/LEARNING_STEP_05_ORDER_COUNTRY.md).
