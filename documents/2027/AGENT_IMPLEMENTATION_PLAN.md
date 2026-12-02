# PayNShip — 역직구 컴파일러 + MD 구현 방향서 (Agent용)

> **<u>업무 로직을 이후 단계로 미루지 말 것.</u>** [AUTO_ENGINE_ALGORITHMS_AND_WORK_PROCESS.md](AUTO_ENGINE_ALGORITHMS_AND_WORK_PROCESS.md)는 실제 구매처·3PL·합배송·통관/신고주체·DDP·운송사 후보를 알고리즘으로 평가하는 핵심 설계다. 해당 문서의 입력·후보 생성·총원가·제약검사·실행/실패복구 및 ENG-01~20 테스트가 이 문서의 추상적 표현보다 우선한다. **현재 제품 기능 구현 완료를 뜻하지 않음.**

**<u>최우선: [제품 헌장](PRODUCT_VISION_COMPILER_AND_MD.md)을 먼저 읽고 비즈니스 목적을 충족하는 기능을 설계할 것. PayNShip은 단순 해외 구매대행이 아니라 국가별 구매/통관/배송 실행계획을 만드는 역직구 컴파일러이며, MD는 컴파일 결과를 활용하는 수익화 엔진이다.</u>**

**<u>가장 중요한 초기 운영 제약: 사업주의 집이 최초 한국 배대지(HOME_HUB)다. 3PL 계약은 초기 전제조건이 아니며, [자택 허브·다중 주문 합배송 추천 핵심 SRS](HOME_HUB_AND_CONSOLIDATION_SRS.md)가 창고/합배송 세부 요구사항의 기준이다.</u>**

**상태: 목표 설계이며 아직 구현되지 않은 영역이 많음.** 기존 동작을 파괴하지 않고 화면에서 확인할 수 있는 고객 가치 중심으로 수정할 것. **Day 0 계획·새 REST API 설계 자체는 요구하지 않음.** 기존 Next.js/Prisma/인증/구매/배송 경로를 우선 활용. 법률 규정·DDP 계약·운송사 요금 검증이 없으면 사용 가능한 금액을 꾸며내지 말 것.

## 0. 개발 자율권·TDD·학습 계약

**이 제품의 사용자에게 Three.js/Next.js/Prisma/DB 내부를 사전 리뷰해 허락받는 절차는 실질적인 검증이 아니다.** [TDD Agent Development Contract](TDD_AGENT_DEVELOPMENT_CONTRACT.md)를 따른다. RED 테스트와 사업 의미부터 작성하고 GREEN 최소 구현, REFACTOR, 실제 CI/빌드/회귀 테스트 결과를 보고한다. 각 작업은 [학습 Step 1](LEARNING_STEP_01_CONSOLIDATION.md)처럼 초심자가 실습할 수 있는 설명과 원본 시각 시안을 함께 제공한다. 실운송사·통관사·결제 승인 없는 것은 안전하게 중단한다.

## 1. 고객이 원하는 하나의 완결된 경험

**비로그인:** MD 상품 발견 또는 URL 붙여넣기 → 상품명뿐 아니라 옵션·SKU·재질·제조국 등 증거/누락 필드 확인 → 국가/수량 선택 → 수입 가능 여부 + 관세/세금 + 배송/수수료 + DDP 지원 + ETA를 **검증 수준에 맞게** 표시. 완전 검증 안 되었으면 '추가 확인 필요/무료 미확정'을 표시하고 요청/운영자 검토로 연결.

**로그인:** 첫 화면은 활성 주문이 있으면 배송이 어디에 있는지, 고객 조치가 필요한지, 실제 확인된 예상도착일, 조회한 마지막 시각, 취소/환불 상태. 주문이 없으면 MD/URL 상품 탐색. 어떤 경우든 상품 탐색은 계속 접근 가능.

**운영 내부:** 한국 매입처 선정, 3PL 창고, 합배송, 통관 정보/신고주체, 운송사 선택, 배송사별 요금은 시스템이 결정하며 고객에게 그 **선택 작업**을 요구하지 않는다. 고객에게는 총비용·절감액(입증될 때만)·ETA·정품 증거·세금과 추가비용·취소환불 권리를 보여준다.

**MD:** 같은 컴파일러를 통해 미국/중국/일본별 판매 가능한 상품을 사전검증하여 카드로 제공. Nike/Adidas의 진짜 재고할인 제품은 미국/중국 현지 동일 SKU/옵션 가격과 관세/총배송비를 비교해서 가격 우위를 입증할 때만 추천 배지. MD 카탈로그도 고객 URL과 별개의 '우회 통관' 로직을 갖지 않는다.

## 2. 에이전트의 주된 작업 단위: Compiler Stage

| 단계 | 기존 코드 검토/연계 | 에이전트가 구현해야 할 고객·사업 결과 | 필수 테스트/증거 |
| --- | --- | --- | --- |
| **PARSE** | `/purchase`, `features/storefront/`, `lib/product-evidence/`, URL allowlist | URL→판매처 상품번호, 정확한 variant SKU·색상·사이즈·가격·통화·상세정보. **제목만 파싱하면 '부분 분석'** | Naver/Musinsa/Daiso 허용 경로; 정확한 옵션 비교; 차단 시 수동 대체 |
| **ENRICH** | 기존 `Product` 증거 필드, 운영자 검토 | 제조국·재질/성분·무게·기능·정품 근거를 필드 단위 source/일시/confidence와 연결 | 누락/불일치/낡은 정보는 검토 상태 |
| **CLASSIFY** | `lib/customs/`, `Product.hsCode` | HS6 후보와 US HTS10/JP9/CN 세칙번호·특별 규정 구분 | 원산지·소재와 국가별 분류 검증; HS6만으로 확정 불가 |
| **VALIDATE** | 국가별 수취인/출고 gate | 미국 FDA/CPSC/FCC·일본 약기법/PSE·중국 CBEC/해관 등 품목·수입 방식 적격성 | 미확정·금지 품목 결제 차단, 법령 기준일 재검증 |
| **PRICE** | `lib/purchases/service-fee.ts`, `documents/Features/Pricing/Spec.md` | 상품+15% 수수료(최소 없음)+국내/국제운임+통관/추가관세/VAT/보험/수수료를 실제 규정과 계약 기반으로 계산 | Decimal money, 국가별 Golden Test Vector, unknown != zero |
| **PLAN** | 자택 HOME_HUB 입고·검수·보관·포장, 구매·배송 상태 및 webhook | **자택 허브에서 같은 수취인의 여러 주문을 합배송·부분 합배송·대기/개별배송 추천하며 절감액과 추가 대기일을 고객에게 제시.** 고객에게 운송사 선택을 시키지 않고 배송 기한/비용/제약 내 DDP 노선 및 합배송/분할배송 내부 최적화 | 실제 운임·부피무게·운영비 포함 비교, DDP 미지원시 공개/보류 |
| **FULFILL** | `PurchaseRequest`, `PurchaseEvent`, 실결제/운송사 서명 게이트 | 구매→입고/검수→송장→통관→배송 추적, 다상품/다박스 확장 | 실제 이벤트만 진행, 중복/역순 및 타계정 접근 차단 |
| **MERCHANDISE** | `features/storefront/` MD 8개 | 컴파일러가 승인한 국가별 상품을 영어/중국어 큐레이션, 현지 가격 우위 증거/희소성/재방문 유도 | 동일 SKU 근거, 실제 통관비/배송 포함 가격, 허위 할인 금지 |

**핵심 산출물:** 자동컴파일이 안 된 상품에서는 이유를 고객이 이해할 수 있도록 표시하고, 운영자가 보강할 필드와 공식 출처를 안내한다. '성공적으로 파싱'이라는 추상 상태만 표시하면 완료가 아니다.

## 3. 실제 화면 단위 검수

### A. Guest Home
- 사용자 탭 구분(2026-11-24): Paste a Link 첫 화면은 고객 URL 입력·목적국·기존 매력적인 parcel world. Discover Korea는 MD 상품 + 검색/카테고리/목적국이며 URL 입력/URL 시작 유도를 제거. How It Works는 구매 과정과 배송·반품·FAQ를 하나로 합침. 언어 전환과 검증된 국별 MD는 여전히 목표.
- URL 입력 → 상품 카드: 판매처 상품 ID, 사진, 브랜드, SKU/옵션/가격, 검증 시각, **제조국·재질·통관 필요정보의 확보 여부**.
- 고객 목적국과 수량을 바꾸면 그에 따른 국가별 수입요건·비용이 재평가되고 '총 예상 부담액' 또는 '**검토 필요**'가 즉시 반영됨.
- 지원하지 않는 소스는 적법한 수동 요청으로 유도. 웹사이트 robots/약관을 우회하지 않음.

### B. Signed-in Home
- 활성 주문 있으면 첫 영역에 배송 상태, 가장 긴급한 고객 조치, ETA/최종 이벤트 시각. 주문 없으면 URL welcome, MD는 Discover Korea에서 접근.
- 여러 상품 및 박스의 상태와 환불 처리 상태 개별 조회. 운송사명·송장번호는 상세에 나타나지만 **운송사 선택 강제 없음**.
- 결제 이전 총비용·관세 부담·DDP/DAP 지원 여부 설명, 배송사 실측/법령 변경시 조건 처리.
- 영어/중국어(간체), 일본 출시에는 일본어 포함. 배송·환불/세금/오류까지 번역 검증.

### C. MD Product Detail
- 상품 정확한 SKU/옵션, 현재가격·정품·제조국 증거, 국가별 배송가능/규제 검토 상태, 총 도착가(검증시), 예상 도착, 추천 이유.
- '미국보다 싸다'는 동일 SKU/색상/사이즈의 미국 현지 실구매 가격·재고·비교시각 및 PayNShip 총 도착비용이 모두 있는 경우만 표시.
- 중국 역시 CBEC 적용 자격/수입방식/관세 포함 최종가가 검증된 경우만 배송가능/절감 배지.

## 4. 연구/데이터 작업: 실제 통관을 가능하게 하는 식별자

에이전트는 다음을 **서류 검증 과제**로 수집·형식화해야 한다. 실제 세율, 제품별 번호, 운임 계약을 가정값으로 확정하지 않는다.

| 대상 | 조사 필드 | 그 결과가 필요한 이유 |
| --- | --- | --- |
| 공통 | 판매처 상품ID, 옵션 Variant ID, SKU/브랜드 모델, 원산지, 구성재질·용도, 수량·거래가, HS6 후보 | 정확한 실제 상품 식별 |
| 미국 | 국가 HTSUS10, 기준시점·추가관세/Section232, FDA/원산지, 수입자와 운송사 수수료, 실제 DDP 지원 | US Landed Cost + 수입적격성 |
| 일본 | 일본 9자리, 우편/특송/일반화물, 간이세율/소비세, 품목별 규제, DDP 여부 | JP Landed Cost |
| 중국 | 중국 세칙번호, 개인우편/적격 CBEC/일반무역, 긍정목록/한도/수취인 인증, 통관사 제휴/거래·결제·물류 일치, DDP 가능성 | CN Landed Cost 및 경로 선택 |
| 물류 | 포장 후 실측 중량/치수, 부피무게, 계약 할증료, 창고 보관·검수·합포장/반품, 보험, ETA | 비용 최적화와 고객 예상일/절감액 |
| MD | 한국 실매입가·정품 증거, 목적국 현지 동일 SKU 매물·실가·재고·세금/운송 원가 | 수익성 및 고객 가격 차익 검증 |

공식 근거: https://hts.usitc.gov/ ; https://www.cbp.gov/ ; https://www.customs.go.jp/english/tariff/ ; https://online.customs.gov.cn/ . 규정 시행일·품목분류·금액은 승인된 실제 소스로 채운다.

## 5. 구현 순서(작업 결과 기준, 'Day 0' 아님)

**자동 엔진 구현을 후순위로 놓지 않는다.** [AUTO-ENGINE](AUTO_ENGINE_ALGORITHMS_AND_WORK_PROCESS.md)의 E1~E7, W1~W7을 이 순서의 세부 작업 단위로 사용하며, W2 구매처 최적화/W3 3PL/W4 합배송/W5 세관·DDP/W6 운송사·전역 최적화는 MVP의 핵심 기능이다. 사용자가 말한 '시스템이 결정'은 후보·제약·비용식·검증·승인·재시도까지 **실행되는 알고리즘**을 뜻한다.


1. **상품 정보 품질** — URL 입력하자마자 제목 말고 통관에 필요한 데이터/누락을 보이는 화면 + 샘플/실제 증거 저장.
2. **국별 Compiler와 계산** — 미국/일본/중국의 수입 방식·코드·관세·추가세·DDP 적격성 판단과 이유 코드; Golden Test.
3. **고객 도착비용** — 옵션/수량/국가별 총액·배송비·관세·통관비·수수료와 '확정/추정/미확정' 상태; 정확한 반올림.
4. **로그인 여부별 경험** — guest MD/URL 홈과 active-order-first signed-in home, 주문정보 보안 및 실추적.
5. **배송 최적화** — 자택 HOME_HUB를 최초 물류 거점으로 하여 입고·검수·보관·실측/부피무게, 동일 수취인 다중 주문 합배송 추천, 실제 비용·추가 대기일·고객 동의. 3PL은 미래 대체 경로. 3PL, 실측/부피무게, 합배송·분할배송, 실제 운임·DDP 가능 경로 최적화, 고객에게 절감액.
6. **MD 성장 엔진** — 국가/언어별 편집·품목 및 정품 검증, 정확한 SKU 국제 가격 비교, 승인 상품 자동 큐레이션, 전환·반품·반복구매 분석.
7. **정책 완성** — Delivered Korea를 벤치마킹한 상품제한/구매단계/환불/배송일/보관/분실·파손 안내, 단 PayNShip 자체 책임/실운영 SLA만 공표.

각 작업은 독립 코드 변경으로 제출하되 **동일 IR/관세/배송 증빙 체계**를 공유. 스키마 추가 시 현재 Prisma 기존 데이터/유료 주문/서명 이벤트를 파괴하지 않는다.

## 6. 테스트와 완료의 정의

- [상세 국가별 SW/CUS/US/JP/CN 규정 테스트 및 Golden Test](TEST_MATRIX.md)와 [통합 요구사항](INTEGRATED_SRS.md)을 따를 것.
- **TC-CUS-001~020 요구사항을 생략하거나 단순 형식검사로 대체하지 말 것.** 상품 국가 변경, 베트남 제조국, HS 불명, 시행일 경계, FDA Prior Notice 구별, CN CBEC 제한, 세액 계산과 반올림, 금액 위조·결제 중복, 실제 브로커 청구 차이 등을 모두 다룬다.
- Golden Test에는 각 국가의 실제 관세사/공식 관세표가 승인한 상품+원산지+국별 세번+통관 방식+과세가격+세금·수수료 구성+효력일이 필요. 승인된 라우트에서 100% 일치해야 자동 견적/결제를 허용한다.
- `npm run type-check`, `npm run test:ci`, `npm run build` 및 변경된 Playwright 시나리오 실제 실행 여부를 PR에 기록. **문서만 수정했으면 테스트 통과라고 쓰지 말 것.**
- 2027 요건은 아직 확정되지 않은 부분이 많으므로 규정 버전/출처/재검토 기한을 유지하고 미확인 시 차단한다.

## 7. 현행과 달라지는 사항

기존 `Product.hsCode` 하나만으로 국가별 승인 불가. `PurchaseRequest` 단일 URL/단일 배송사 모델은 다상품·합배송/분할배송 지원에 부족. 현행 MD 8개는 국가별 실제 수입가능성/총도착액 검증 미완료. Naver URL은 정책상 직접 수집 차단. 로그인 후 주문우선 홈, 실제 운송사, 결제 후 환불, DDP는 계약·실검증 전까지 구현 완료라 표시하지 않는다.

**주의:** 기존 보안(사용자 소유권, 통관 만료 검증, 결제/운송사 서명, 이력보존, 암호화/PII)은 후퇴시키지 않는다. 새 API 신설이 아니라 고객 결과와 컴파일 과정의 정합성이 완료 기준이다.

## 8. 나머지 상세 문서

- [PRODUCT_VISION_COMPILER_AND_MD.md](PRODUCT_VISION_COMPILER_AND_MD.md) — 제품 정체성과 사업 전략 (최상위)
- [KOREAN_CUSTOMS_SW_TEST_REQUIREMENTS.md](KOREAN_CUSTOMS_SW_TEST_REQUIREMENTS.md) — **CUS-01~14 / 미국·일본·중국 / TC-CUS-001~020 원문 상세 요구사항**, Golden Test.
- [INTEGRATED_SRS.md](INTEGRATED_SRS.md) — 세부 SW 요구사항
- [TEST_MATRIX.md](TEST_MATRIX.md) — 검증 시나리오
- [UX_MD_AND_SERVICE_GUIDE.md](UX_MD_AND_SERVICE_GUIDE.md) — UI/MD/환불
- [CURRENT_TO_TARGET.md](CURRENT_TO_TARGET.md) — 현행/목표 차이

## Main-screen implementation update — updated 2026-11-24

The previous Step 2 delivered a local compiler preview and did not change the main customer journey. [Step 3](LEARNING_STEP_03_MAIN_COMMERCE_HOME.md) corrects that gap: three distinct primary tabs (home URL/welcome, Discover Korea MD without URL entry, combined How It Works/shipping/returns/FAQ), destination-aware URL/MD handoff, signed-in owned active-order summary, Orders & quotes page naming and the original storefront styling restored at the owner’s request. This is a partial implementation of sections 3A/3B: live evidence compilation, national tariff Golden Vectors, translations/currency, complete refund operations and multi-package fulfillment remain outstanding. A tab rename alone is not completion of the compiler requirements.

## Discover Korea owner correction — 2026-11-24

[Step 4](LEARNING_STEP_04_STORE_DISCOVERY.md) records the owner correction: remove search, “Shop by category” and “Brands & stores.” The rejected directory and its artwork/data are removed. Discover Korea opens on the existing eight product references, with a compact dropdown for five populated categories and the existing destination handoff. Retired search filters are ignored. Delivered Korea and JD Global were inspected as rendered visual references; no live product feed, new purchasing support or country-approved MD was added. The three tabs and restored cream/blue/coral design remain.

## Subsequent order-country and MD update — 2026-11-29

[Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md) supersedes earlier browse-country instructions: home and Discover omit destination controls; the order prefers an explicit choice/saved address, then a trusted network hint, otherwise manual selection. Search and the rejected directory remain removed. [The MD research](MD_REFERENCE_RESEARCH_AND_ASSORTMENT.md) compares actual merchandise and proposes a narrow assortment with separate product type, brand, seller and collection fields. It does not implement a new feed, ranking, prices or supplier relationship. HOME_HUB remains the initial fulfillment model; an external 3PL is not an MVP prerequisite.
