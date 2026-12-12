# 제품 기준

> **<u>V3 최우선 기능은 자동 의사결정 컴파일러다.</u>** [AUTO-ENGINE 구매처·3PL·합배송·통관·DDP·최저 총운임 알고리즘](2027/AUTO_ENGINE_ALGORITHMS_AND_WORK_PROCESS.md)을 참조한다. MD/URL 고객 진입점 모두 같은 엔진을 통해 후보 실행계획을 평가한다. 실제 1인 사업 운영을 위한 구매처·창고·운송사 선택·비용 및 장애 복구는 나중에 미룰 부가기능이 아니다. 목표 사항은 현재 구현과 구분한다.

> **<u>2027 최상위 제품 방향: 역직구 컴파일러 + MD.</u>** 현재 화면은 목표를 구현하지 못했다. 고객이 한국 상품 URL/MD 카드에서 옵션·수량·국가를 선택하면, 동일 Compiler가 상품 식별·원산지/HS·국별 규제·DDP/운송/합배송·총도착비/배송 추적을 일관 처리해야 한다. 설계의 우선 기준: [제품 헌장](2027/PRODUCT_VISION_COMPILER_AND_MD.md). 기존 V2 기능 설명은 구현 현황이지 최종 방향이 아니다.


> **버전 구분:** 이 문서의 기존 고객 흐름과 구현 내용은 2026-11-18 기준 V2입니다. [2027 V3 통합 SRS](2027/INTEGRATED_SRS.md) · [에이전트 작업 계획](2027/AGENT_IMPLEMENTATION_PLAN.md) · [현행↔목표 비교](2027/CURRENT_TO_TARGET.md)는 **아직 구현되지 않은 목표**입니다. V3에서는 비로그인 MD/URL 상품 탐색과 로그인 후 활성 주문·배송 우선 홈, 국가별 관세 엔진, 배송비 최적화 및 판매처 Adapter를 구현합니다. 기존 AI 채팅은 복원하지 않습니다.

## Integrated customer journey — 2026-11-18

The home uses a reference-inspired 3D packing studio with a softer parcel character, an airplane, grounded lighting and safe WebGL fallback. Discover Korea opens on eight product references at four per page, with compact category selection and exact draft handoff. Destination selection is deferred to the order form. Search, category tiles and the brand/store directory were removed at the owner's request. Cream, cobalt, coral and navy are shared across customer pages. See [welcome](../components/home/README.md) and [catalog](../features/storefront/README.md).

The fee is 15% of merchandise with no minimum. Public estimates preserve unknown charges and exact variant matching. Existing paid quotes keep their original amounts. The seven initial destinations are VN, TH, PH, ID, CN, JP and US, subject to actual route review.

The [local customer workspace](../features/workspace/README.md) persists fictional account/credit/payment/delivery/support data. It is not a production wallet. The [reseller API](../features/reseller/README.md) submits owned requests through the same review logic. Real provider operations and current customs evidence remain release prerequisites.

변경일: 2026-11-13.

**현재 신규 견적 정책은 상품 소계의 15%, 최소 수수료 없음**입니다. 과거 15%/판매처 주문당 최소 ₩10,000 규정은 이미 결제된 기존 견적의 이력 재검증에만 적용하며 새 주문 견적에는 적용하지 않습니다. 배송·보험·수입 비용은 별도이며 공개 요청 화면에 항목별 계산을 표시합니다. 고객 입력 가격은 미검증이고 미확인 비용은 0이 아닙니다. 검토된 catalog의 정확한 옵션·국가·수량과 24시간 이내 유효 근거가 있을 때만 전체 예상액을 계산합니다. 초기 catalog는 비어 있습니다. 자동 공개 견적의 초기 대상은 미국·중국·일본이며 기존 수동 접수 국가와 과거 기록은 유지합니다. 신규 세 나라 서버 견적은 국가별 검증 수입 비용 금액을 요구합니다. [가격 명세](Features/Pricing/Spec.md).

PayNShip은 한국 판매처에서 해외 고객 대신 상품을 구매하고 국제 배송을 관리합니다. 아시아권과 미국을 포함한 여러 국가의 요청을 받지만 국가 선택 목록이 배송·통관 지원 보장을 뜻하지는 않습니다.

## 첫 방문과 계정

홈은 크림·코발트·코럴 색상과 Three.js 택배 상자·지구 장면, 3단계 안내·FAQ를 제공합니다. Three.js는 클라이언트에서 지연 로딩하고 준비 전·WebGL 실패 시 SVG로 대체합니다. 4초의 등장 움직임 뒤 정지하고 입력·회전에 짧게 반응하며 움직임 줄이기·화면 밖 렌더링 정지·자원 해제를 지원합니다. URL hostname 라벨은 파싱값이며 상품이나 실제 배송을 확인한 결과가 아닙니다.

`/orders` 게스트 화면은 설명용 요청 카드를 표시하고 `/settings/delivery`는 수취인·주소·통관 필드를 설명합니다. 실제 개인 기록은 인증 뒤 기존 소유권 검사를 따릅니다. `/purchase`는 로그인 전 상품 초안을 준비하며 저장·제출에는 로그인이 필요합니다. 계정 화면은 이메일·비밀번호와 Google·Apple·Naver를 제공합니다. Apple·Naver는 실제 제공자 설정과 배포별 활성화가 필요하며 설정 전에는 OAuth를 시작하지 않습니다. `/signup` 확인 메일과 안전한 callback을 사용하고 Naver 이메일도 별도 확인 후 개인 기능을 사용합니다. 비밀번호 복구는 아직 구현하지 않았습니다. 기존 `/demo` 및 국가·결제·배송 정책과 DB 스키마는 유지합니다. [입문 안내](Reference/BEGINNER_GUIDE.md)를 참고하세요.

## 고객 흐름

1. 상품 URL을 입력하면 로그인 없이 상품 입력 화면으로 이동합니다.
2. 카테고리·옵션·수량·도착국을 선택하고 URL에서 파싱한 판매처·판매점 식별자·상품 번호·정규 주소, 사업 범위와 해당 국가의 수취인 요건을 확인합니다. 정확히 일치하는 수집 샘플은 조회 시각을 명시한 과거 관측값만 보여주며, 수집 차단·실패는 미확인 정보로 안내합니다.
3. 요청을 저장할 때 이메일 인증 계정으로 로그인하고 배송 프로필을 저장한 뒤 구매 요청을 제출합니다. 선택한 도착국과 저장 주소 국가가 다르면 제출 전 주소 또는 선택 국가를 수정해야 합니다.
4. 본인 요청의 검토·견적·결제·구매·입고·출고·배송 현황을 확인합니다.
5. 검토된 견적이 있으면 외부 결제 페이지로 이동합니다.
6. 해당 요청에 문의를 남기고 운영자 답변을 확인합니다.

실제 운송장·이벤트가 없으면 배송 예정일이나 배송 완료를 만들어 보여주지 않습니다. 제출은 구매 계약 확정이나 국내 판매처 발주가 아닙니다.

로그인 전 상품 초안은 같은 브라우저 탭의 sessionStorage에 4KiB 이내로 저장하며 24시간 뒤 만료됩니다. 초안 필드는 URL·카테고리·수량·상품 옵션·도착국뿐이며 배송 주소·통관 식별자 필드를 포함하지 않습니다. 옵션에 개인정보를 입력하지 않도록 안내합니다. 브라우저 저장소가 차단되면 로그인 이동 전 저장 실패를 알립니다. 이 공개 화면은 서버 인증을 우회하거나 실제 구매 요청을 생성하지 않습니다.

개발 미리보기에서도 같은 탭의 유효한 상품 초안을 한 번 읽어 이어가고 없으면 빈 입력으로 시작합니다. 상품 예제는 직접 선택해야 하며 입력 URL을 예제로 덮어쓰지 않습니다. 원래 공개 초안은 수정·삭제하지 않고, 미리보기의 상품 편집·배송정보·생성 요청·문의는 메모리에서만 변경합니다. 화면 이동은 편집 값을 유지하지만 새로고침하면 변경은 초기화되고 원래 공개 초안을 다시 읽습니다. 예제 요청·배송은 가상 데이터로 표시하며 실제 서버 데이터와 연결하지 않습니다.

`/demo`는 Supabase의 별도 `demo_*` 테이블을 읽어 샘플 상품·가상 고객·가짜 배송 상태를 표시하는 공개 교육용 페이지입니다. 모든 레코드는 허구이고 `SAMPLE_ONLY`로 구별하며 Supabase Auth 계정, 실제 `users`·`products`·`orders` 테이블, 결제·구매·운송장과 연결되지 않습니다. SQL Editor에서 [demo-data SQL](../prisma/sql/2026-11-08-demo-data.sql)을 별도로 적용해야 하며, 이 페이지는 실제 카탈로그나 관리자 배송 관리 화면이 아닙니다.

## 초기 자택 배대지와 합배송 추천(V3 목표)

**<u>고객 상품이 도착하는 첫 번째 한국 거점은 사업주의 집(HOME_HUB)이다.</u>** 한국 쇼핑몰에서 네 집으로 발주, 국내 택배 수령·운송장 스캔, 상품 검수·보관, 여러 주문의 합배송/부분/대기/개별배송 알고리즘 추천, 고객 절감액과 추가 대기일·동의, 실측 후 국제운송사/통관/DDP 재검증, 해외 출고·추적의 흐름으로 운영한다. 3PL은 주문이 증가한 뒤 동일 허브 인터페이스로 교체한다. [자택 허브/합배송 상세 요구사항](2027/HOME_HUB_AND_CONSOLIDATION_SRS.md). 이는 아직 구현되지 않은 목표이다.

## 운영 흐름

Order-country consistency (2026-12-06): browsing has no destination control. The order uses an editable trusted-network suggestion, with explicit choices and saved addresses taking precedence. Submission sends the displayed country as `expectedDestination`; the server rejects a changed saved country before creating the request. The profile remains the source of the actual encrypted delivery snapshot. Exact retries preserve accepted orders. This does not certify a route or replace quote/customs review.

운영자는 서버 권한 검증 후 요청 목록과 상세 배송정보를 조회합니다. 상품 실재·옵션·재고·가격·재질·원산지·중량·치수·HS 분류·도착국 요건을 증빙과 함께 검토하고 승인된 입력으로 견적을 계산합니다.

결제는 서명 webhook으로 확인합니다. 이후 국내 구매 → 창고 입고 → 검수·포장 → 배송사 인계 → 배송 현황을 기록합니다. 주문 상태와 CS는 같은 요청을 기준으로 관리합니다. 관리 화면은 이 업무에 필요한 목록·상세만 남깁니다.

## 범위와 한계

- **현행 V2:** 대화형 AI, 모델 API, 과거 AI 기반 고객 대시보드, Docker 개발 실행은 제거되었습니다. **V3 목표:** AI 채팅/자동 세관 판정 기능은 복원하지 않고, 로그인 고객이 실제 주문·배송·필요 조치를 확인하는 새로운 경량 주문 대시보드를 구현합니다(아직 미구현).
- 고객 제출은 URL의 host·상품 경로만 확인합니다. 별도 운영자 증거 CLI로 공개 페이지 샘플을 수집할 수 있으며 가격·재고·통관 누락 사항은 검토가 필요합니다.
- 식품·식물·동물성 제품·의약품·주류·담배는 초기 사업 범위에서 제외합니다. 법적으로 모든 국가에서 금지라는 뜻은 아닙니다.
- 고객 카테고리는 사실 확인을 대체하지 않습니다. 허위 분류는 운영자 검토에서 거절합니다.
- 정적 견적은 운영자가 검증한 CIF/FOB 가격 기준·종가 관세율·세율로 계산합니다. 국가별 복잡한 종량세·추가 규제·면세 규칙을 자동 구현한 엔진은 아닙니다.
- 실시간 배송은 제공자별 adapter가 실제 이벤트를 정규화하여 서명 gateway로 전달해야 합니다. 코드 계약만으로 외부 계약이 완료되지 않습니다.
- 고객 통관 식별자는 도착국의 실제 요구에 맞게 사용합니다. 모든 해외 사용자에게 한국 개인통관고유부호를 요구하지 않습니다.
- [국가별 정책](Reference/COUNTRY_CUSTOMS.md)은 개인정보를 최소 수집하고 형식 검사와 실제 증빙 검토를 분리합니다. 선택 가능한 국가 수와 출시 지원 국가는 다릅니다.

## 데이터

| 신규 모델 | 책임 |
| --- | --- |
| `DeliveryProfile` | 고객별 암호화 배송 프로필 |
| `PurchaseRequest` | URL·옵션·수량·도착국·암호화 배송 스냅샷·검토·견적·결제·송장·상태·버전 |
| `PurchaseEvent` | 고객·운영자·제공자 상태 기록 |
| `PurchaseSupportTicket` | 요청에 연결된 암호화 문의·답변·처리 상태 |
| `PurchaseQuota` | 계정·전체의 기간별 처리량 |
| `PurchaseWebhookReceipt` | 결제·배송 이벤트 중복 수신 방지 |

기존 Prisma 모델은 과거 데이터 보존을 위해 유지합니다. 새 SQL은 테이블 추가와 앱 테이블의 RLS·브라우저 권한 차단을 포함합니다. 실제 원격 DB에 적용했다고 가정하지 않습니다.

과거 API는 middleware에서 410으로 차단하고 과거 관리 화면은 구매 관리로 이동합니다. 운영자의 상태 변경·결제 대조·수취인 근거 업데이트는 별도 action이며 결제 이후 금액과 진행한 구매 단계를 임의 초기화하지 않습니다. 배송 완료는 서명된 실제 배송 이벤트로만 표시합니다.

[요청·결제 API](Features/Order-Checkout/Spec.md) · [상품 검토](Features/Product-Data-Pipeline/Spec.md) · [기능 상태](Features/STATUS.md) · [보안](Reference/SECURITY.md)

## Main customer experience — updated 2026-11-24

The default home preserves the original URL-first hero and full-size Three.js view. Country choice now belongs to the order form. The owner’s screen-design correction preserves the original cream/blue/coral visual style. Following the 2026-11-24 tab-role correction, navigation is Paste a Link / Discover Korea / How It Works: URL entry and the welcome live on home, MD cards live only on Discover Korea without a URL-entry prompt, and the illustrated buying journey, costs, shipping, returns and FAQ share `/guides/how-it-works`. The former shipping/returns route redirects to that guide; signed-in customers also see Orders and a count of active records needing attention. Orders & quotes includes pre-payment reviews as well as paid progress, without treating a request as a paid order. Existing routes and checkout semantics are preserved. Signed-in home loads at most three owned attention-first active records through the existing purchase API; guests retain discovery and do not request private data. A public shipping/returns guide distinguishes implemented support from unimplemented post-payment refund automation and live consolidation. [Scope and remaining targets](2027/LEARNING_STEP_03_MAIN_COMMERCE_HOME.md).

## Discover Korea owner correction — 2026-11-24

The owner rejected the directory expansion. Search, “Shop by category” and “Brands & stores” are removed; product photographs follow compact category selection directly; the later order-country correction removes browse destination controls. Five populated shelves and the original eight product references remain. Old search parameters are ignored; directory-only category bookmarks fall back to All finds. Delivered Korea and JD Global were inspected as visual references, including their rendered pages. No product feed, new purchasing support, prices, customs or fulfillment capability was added. [Scope and verification](2027/LEARNING_STEP_04_STORE_DISCOVERY.md).

## Destination and merchandise follow-up — 2026-11-29

Both public browsing tabs omit country controls. At the order, explicit choices precede saved address and trusted network-country suggestions; unavailable/unsupported hints require manual selection. Automatic hints do not establish a verified destination or eligibility. The authenticated profile and quote/payment rules remain authoritative. [Step 5](2027/LEARNING_STEP_05_ORDER_COUNTRY.md).

[Detailed MD research](2027/MD_REFERENCE_RESEARCH_AND_ASSORTMENT.md) compares Delivered Korea/JD with the current eight references and proposes a narrow, evidence-backed assortment plus separate product-type/brand/seller/collection fields. New feeds, prices, supplier agreements and the proposed 24-SKU selection are not implemented.

December 5 order continuity: the shared order form retains a matching catalog product's local photograph, name, seller and option guidance above its fields. It matches the current validated listing and removes stale context after a link change; pasted links receive the same treatment. The order heading is “Make it yours,” and destination remains order-only. This display context adds no verified price, SKU selection, eligibility, network lookup or draft-storage fields. [Scope and checks](2027/LEARNING_STEP_05_ORDER_COUNTRY.md).
