# MD reference research and a practical assortment

Updated 2026-11-29 (Asia/Seoul). Public pages were inspected on November 25 and revisited on November 29. This is an assortment proposal, not a newly launched catalog, supplier agreement or country approval. The implemented country change is in [Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md).

## What the comparison actually shows

PayNShip needs more reasons to want a particular item. Adding retailer names and category tiles did not provide those reasons. The owner removed that directory, search and the category tile wall; those removals stand. Keep the original cream/blue/coral storefront and put the improvement into the merchandise itself.

| Dimension | Delivered Korea: observed public experience | JD Global: observed public experience | PayNShip: current code | Appropriate next step |
|---|---|---|---|---|
| Merchandise | Store pages contain actual product photographs, named items and offers | Broad category navigation and prominent promotional merchandise | Eight seller references, four per page | Build a small, coherent selection with useful product facts |
| Recognizable sources | Olive Young, Daiso and MUSINSA have dedicated shopping entry points | Multi-category retail breadth | Five sellers across eight references | Source specific items from credible sellers; a retailer logo alone is not merchandise |
| Purchase information | Cards expose KRW/converted prices, packs and promotional labels | Dense commerce and offer presentation | No current price or inventory snapshot on cards; most options still need review | Verify exact variant, pack count, price conditions and observation time before displaying a price |
| Freshness | November 25 and 29 Olive Young listings differed; the latter included seasonal award sets | Promotion-led storefront | Evidence dates remain November 16–17; code releases do not update them | Maintain an explicit review/expiry schedule |
| Shopping structure | Retailer pages provide substantial merchandise behind each entry | Many departments justify extensive navigation | Five populated shelves, some with just one reference | Avoid empty categories and a large tag cloud; organize around a few useful collections |
| Service scope | Purchase/forwarding services and shipping tools are advertised | A much broader retail ecosystem | Request/quote foundations and a synthetic consolidation compiler | Retain our scope boundary; demonstrate usable order review before expanding departments |

Sources: [Delivered Korea home](https://www.delivered.co.kr/ko), [store list](https://www.delivered.co.kr/en/stores), [Olive Young merchandise](https://www.delivered.co.kr/en/stores/oliveyoung), [Daiso merchandise](https://www.delivered.co.kr/en/stores/daiso-korea), [JD Global](https://global.jd.com/). These are observations, not a conversion-rate study. Dynamic/cached listings can differ by visit. JD's text-only response omitted much of the layout; its rendered Chromium page was also inspected on November 25. Competitor images were used for inspection, not added to our public assets. Their authenticity, discount and partnership claims do not transfer to PayNShip.

## Our inventory audit

The actual source is [references.json](../../features/storefront/catalog/references.json), with dated provenance in [collection-evidence.json](../../features/storefront/catalog/collection-evidence.json).

| Shelf | References | Current examples | Gap |
|---|---:|---|---|
| Beauty | 2 | rom&nd tint; ROUND LAB cleanser | No coordinated selection, live offer or completed shade/ingredient review |
| Stationery | 2 | ICONIC notebook; MONAMI pen | Too few alternatives; cover/pen options need exact matching |
| Home | 1 | wiggle wiggle mug | Fragile item without measured packing cost |
| Accessories | 1 | wiggle wiggle shopper | Only one choice; dimensions/materials need verification |
| K-pop | 2 | BTS album; SEVENTEEN light stick | No current release calendar; battery/edition questions remain |

There are seven distinct brand/artist labels and five sellers. Olive Young, Daiso and a clothing assortment are not implemented feeds. The current product copy creates atmosphere but seldom answers “why this item, which version, and what does it cost?” The request action still opens a draft; it does not reserve stock. More attractive cards alone cannot fix that evidence gap.

## Assortment we can operate from HOME_HUB

Start with a **target of 24 reviewed SKUs in three collections**, eight each. This is a planning target, not current inventory or a promise to obtain every candidate. Keep enough variation to compare, while limiting inspection, storage and variant handling. Do not expose an empty collection to reach the target.

| Proposed collection | Candidate pool | Why investigate | Review before publication |
|---|---|---|---|
| A little colour from Korea | rom&nd, ROUND LAB; selected Anua/Torriden items found through Olive Young | Recognizable brands with specific sizes/shades rather than generic “K-beauty” | Exact SKU/pack/shade, ingredients, current offer, seller conditions, country/carrier review; no medical or efficacy claims |
| Small things for your desk | ICONIC, MONAMI, selected Daiso stationery/pouches | Clear everyday use; visually coherent selection | Exact design/count, materials, dimensions, ink/liquid restrictions if relevant; measure packed weight |
| Everyday bags & little gifts | wiggle wiggle bags and non-powered accessories; selected Daiso pouches | Potentially simple inspection and compact storage | Actual dimensions, licensed design/source, stitching/colour options and packing evidence; do not assume every accessory is lightweight |

These are editorial candidates, not proven bestsellers. Olive Young and Daiso are **retailers**; rom&nd and ROUND LAB are **brands**. A product sold in Korea is not automatically Korean-made. Origin remains a separate evidence field.

Concrete starting points for the curator:

- Revalidate the existing [rom&nd listing](https://www.romand.co.kr/product/detail.html?product_no=958) and [ROUND LAB listing](https://roundlab.co.kr/product/detail.html?product_no=36); preserve their old evidence date until a new observation is recorded.
- The [Olive Young shelf](https://www.delivered.co.kr/en/stores/oliveyoung) exposed Anua skincare on November 25 and Torriden skincare on November 29. Investigate one modest pack per candidate, then locate the original seller SKU. Promotional multipacks are not interchangeable with a single bottle. No competitor price is imported into our catalog.
- A fabric pouch appeared in the [Daiso shelf](https://www.delivered.co.kr/en/stores/daiso-korea), linking to product 1082475. Its detail page was unavailable to the web reader, so variant/material/price validation is **pending**. This is a sourcing lead, not a verified SKU.
- For clothing, [MUSINSA STANDARD's black tee listing](https://www.musinsa.com/products/2411190) is a concrete candidate. The search snapshot is older and includes conditional promotion wording; do not use its price as today's unconditional offer. Start with a few exact size/colour variants only after measurements, availability and return terms are checked. Clothing is the next small capsule, not an empty launch category.
- Keep K-pop as an occasional verified release collection. Artist, edition, inclusions and pre-order date matter more than a generic “popular” badge. Do not turn the existing light stick into a shipping-approved recommendation.

Daiso's low shelf price is not automatically a good cross-border purchase. At our existing 15% fee, a hypothetical ₩5,000 item produces ₩750 gross service fee; ₩30,000 produces ₩4,500. Neither is profit: payment, handling, packing and other costs remain to be measured. Small add-on items may make sense alongside other orders, but live consolidation and its savings are not yet available. No minimum fee or paid quote is changed here.

## Why not copy electronics and flight tickets?

JD's own [2020 Trip.com partnership announcement](https://jdcorporateblog.com/jd-and-trip-com-partner-to-provide-more-travel-benefits-to-chinese-consumers/) describes a travel supply relationship. This is historical evidence about JD's wider ecosystem, not proof of today's Global homepage ticket availability or a supplier relationship we can use.

For our proposed MVP, flights are a separate booking, cancellation and customer-support operation. Electronics introduce additional model/compatibility, warranty, battery and route questions. This is an operational scope judgment, not a claim to know the owner's budget. Defer both departments. Borrow JD's clear merchandise hierarchy, not its number of businesses. An external 3PL remains unnecessary for the initial HOME_HUB model.

## Replace loose tags with a small, typed vocabulary

This is a proposed data model; it is **not implemented** by this change. Existing `shelf` and purchase/compliance `category` are already separate and must stay separate.

| Field | Example | Purpose |
|---|---|---|
| `productType` | `stationery.notebook`, `accessories.pouch`, `beauty.cleanser` | One primary product classification; never a retailer name |
| `brandId` | `iconic`, `round-lab`; unknown if unverified | Who made/branded the product |
| `sellerId` / source URL | `yes24`, `olive-young`, `daiso` | Where this exact offer can be sourced |
| `collectionIds` | `desk-finds`, `everyday-gifts` | At most two curator-assigned shopping stories |
| `variant` / `packCount` | blue cover, one notebook | Exact offer identity; unknown blocks an exact quote |
| `offerEvidence` | amount, currency, conditions, observed/expiry time, source | Whether a price can be displayed, without guessing stock |
| `handlingEvidence` | measured packing; battery/liquid/fragile facts | Internal review and compiler constraints, not marketing tags |
| `routeEvidence` | country, rules, recipient, expiry, review state | Per-order eligibility; never inferred from IP |

Customer navigation uses the primary product category. The card uses brand, specific name/variant, photograph, a useful selection reason, evidence-backed price when available, and the request action. Retailer identity belongs in secondary product information. Collections group actual items on the page; they must not become another Brands & Stores directory.

Permit at most one or two meaningful card badges. “New” needs an observed release date and a defined time window. A discount needs the same variant, a valid comparison and its conditions. “Popular” needs a named source/time window or our measured activity. “Easy to pack” needs measured packing evidence. Otherwise omit the badge. Do not use unverified “best,” “cheap,” “ships everywhere,” or decorative piles of tags.

## Curator workflow and acceptance criteria

1. Collect candidates from original seller pages; record why each belongs in a collection. Respect source access rules and image permissions.
2. Resolve exact product/variant/pack identifiers, allowed source URL, photo provenance and seller conditions. A blocked page remains pending; do not bypass it.
3. Record price/stock observations separately with timestamps and expiry. Recheck before quoting; stale evidence must stop a price claim rather than silently refresh its date.
4. Review handling and destination evidence. Unknown rules stay under review. Publishing a product reference is distinct from approving an order or accepting payment.
5. Publish only a complete, coherent collection. Explain selections with concrete facts; preserve the current storefront styling and no-search/no-directory decision.
6. Review weekly: product impressions → product requests → verified quotes → paid orders, plus rejection reasons, returns, handling time and measured packing cost. Establish actual baselines before claiming an uplift. Aggregate measurements should not expose customer details.

The next catalog implementation needs deterministic tests for taxonomy, missing/expired offer evidence, exact variant handoff, collection bounds and price conditions. Any automated ranking must have typed inputs, explicit rules and a trace; this report does not introduce an opaque recommendation model. URLs and MD products must converge on the same commerce compiler.

## Delivered in this change versus follow-up

Implemented: browsing destination controls removed; editable request-level country suggestion from trusted network metadata; manual fallback and preservation of explicit customer choices. The original eight references and current design remain.

December 5 continuity improvement: the same eight listing references now supply a compact photo/name/seller/option summary at the order, matched to the current validated URL. This helps customers recognise their selection while confirming options and destination. It does not expand the assortment, resolve exact variants or establish current price/stock/eligibility.

Researched/proposed: the assortment, candidate sourcing queue, typed vocabulary and curator workflow above. Not implemented: new product feeds, verified candidate prices, supplier partnerships, clothing capsule, ranking, live multi-order checkout, booking or country eligibility. The next material MD improvement is publishing a small set of fully evidenced items, not adding more navigation.
