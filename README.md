# PayNShip

> **<u>핵심 사업 로직: 자동 구매처 선정·3PL/합배송·통관/신고주체·DDP·최저 합법 총운임 의사결정 엔진.</u>** [AUTO-ENGINE 세부 알고리즘 및 1인 운영 Work Process](documents/2027/AUTO_ENGINE_ALGORITHMS_AND_WORK_PROCESS.md) ← 에이전트의 최우선 작업 명세. 고객에게 창고·배송사 선택을 요구하지 않고, 실제 계약 요금/관세·제약 검증으로 실행계획을 계산한다(현재 설계 목표, 미구현).

> **<u>PayNShip = 역직구 컴파일러 + MD 수익화 엔진.</u>** 단순 한국 상품 배송대행이 아니라 URL/상품·옵션·국가 입력을 국가별 수입적격성·관세·DDP/배송 계획·총도착액으로 컴파일하고, 같은 엔진으로 사전 검증한 MD 상품을 추천한다. 최상위 제품 헌장: [PRODUCT_VISION_COMPILER_AND_MD.md](documents/2027/PRODUCT_VISION_COMPILER_AND_MD.md). 이는 **2027 목표, 미구현**이다.


> **2027 제품·개발 목표 (미구현):** [한국어 관세 SW/Test 3국·20개](documents/2027/KOREAN_CUSTOMS_SW_TEST_REQUIREMENTS.md) · [통합 SRS](documents/2027/INTEGRATED_SRS.md) · [화면/MD/서비스 정책](documents/2027/UX_MD_AND_SERVICE_GUIDE.md) · [실제 코드 변경 실행서](documents/2027/AGENT_IMPLEMENTATION_PLAN.md) · [SW/Test 검증표](documents/2027/TEST_MATRIX.md) · [현행/목표 문서 대조](documents/2027/CURRENT_TO_TARGET.md). 본 README의 기능 설명은 현행 동작을 뜻하며 V3의 구현 완료를 의미하지 않습니다. 방문자는 MD 탐색과 URL 미리보기를, 로그인 후 활성 주문자는 주문 현황 우선 홈을 사용하는 것이 목표입니다. 구매처·배대지·택배사 선택은 내부 오케스트레이션으로 추상화하되, 가격·관세 부담·배송 예상·환불 조건은 공개합니다.

## 초기 운영 물류 모델: 집이 한국 배대지

**<u>초기에는 별도 3PL이 아니라 사업주 자택 `HOME_HUB`에서 한국 쇼핑몰 택배를 직접 수령·검수·보관·합포장·해외 출고한다.</u>** 고객의 여러 주문이 존재하면 컴파일러가 개별/전체/부분/대기 합배송을 비교하여 **실제 배송비 절감액과 추가 대기일**을 추천하고, 고객 동의와 세관·운송사 검증 후 실행한다. 장래 3PL은 이 허브를 대체하는 선택지이며 최초 MVP의 전제가 아니다. [자택 허브·다중 주문 합배송 SRS / Work Process / TDD](documents/2027/HOME_HUB_AND_CONSOLIDATION_SRS.md). 현재 구현 완료가 아닌 목표다.

## 직접 생성한 PayNShip UI 원본 PNG

**생성했던 사진을 SVG로 대체하지 않고 원본 그대로 GitHub에 저장했다.** [합배송 추천 대시보드 PNG](documents/2027/assets/images/paynship-consolidation-original.png) · [자택 물류 운영 대시보드 PNG](documents/2027/assets/images/paynship-home-hub-original.png). 디자인의 시각적 기준은 두 원본이며, [React 시안 구현](components/consolidation/ConsolidationPreview.tsx)은 아직 실서비스 기능이 아닌 개발용 미리보기다.

## White + Orange UI 미리보기 (2026-11-22)

고객 합배송과 자택 운영자 화면의 **흰색 배경 + 주황색 포인트** UI를 개발자 전용 `/dev/consolidation`에 추가했다. [고객/운영자 컴포넌트](components/consolidation/ConsolidationPreview.tsx) · [반응형 CSS Module](components/consolidation/ConsolidationPreview.module.css) · [UI 명세](documents/2027/UI_WHITE_ORANGE_CONSOLIDATION.md) · [문구 테스트](lib/compiler/consolidation/__tests__/presentation.test.ts). 고객 표제는 “함께 배송하면 8,000원 아낄 수 있어요”이며 기존 “합배송을 추천합니다”는 사용하지 않는다. **모든 주문번호·가격·선택 동작은 가상 시안**, 실제 배송·DDP·결제/동의 기능이 아니다. `PAYNSHIP_DEV_PREVIEW=1 npm run dev` 후 개발환경에서 `http://localhost:3000/dev/consolidation` 확인.

## 개발 운영 원칙: Autonomous TDD + 사용자 학습

**<u>사용자는 Three.js/Next.js/DB 코드를 사전 승인할 필요가 없다. 에이전트가 TDD를 통해 구현·회귀 검증하고, 사용자는 결과물과 예제를 실행하며 배운다.</u>** 단, 실제 계약·유료 구매·고객 데이터 공개·통관 신고·실운송/배포 등의 외부 영향은 필요한 법적/사업적 승인과 증빙 없이 실행하지 않는다.

- [TDD 에이전트 개발 헌장](documents/2027/TDD_AGENT_DEVELOPMENT_CONTRACT.md) — 토스 선언적 코드, 네 가지 품질 기준, RED/GREEN/REFACTOR, 기술 선택 책임, 학습 기록.
- [첫 학습: 합배송 추천 코드·테스트](documents/2027/LEARNING_STEP_01_CONSOLIDATION.md) — 단위 테스트 예시와 실제 소스 읽는 법.
- [합배송 순수 함수](lib/compiler/consolidation/recommend.ts) · [Vitest 17개 시나리오](lib/compiler/consolidation/__tests__/recommend.test.ts) — **실제 고객 견적/DB/배송사와 아직 미연결**.
- [고객 합배송 시안](documents/2027/assets/customer-consolidation-wireframe.svg) · [자택 운영자 시안](documents/2027/assets/operator-home-hub-wireframe.svg) — 새로 제작한 SVG 시각 자료; 실제 배포 화면 아님. 기존 상품사진은 `features/storefront/catalog/references.json`에 출처가 기록되어 있다.

**처음 읽기:** [제품 정체성](documents/2027/PRODUCT_VISION_COMPILER_AND_MD.md) → [자택 합배송 요구사항](documents/2027/HOME_HUB_AND_CONSOLIDATION_SRS.md) → [테스트](lib/compiler/consolidation/__tests__/recommend.test.ts) → [구현](lib/compiler/consolidation/recommend.ts).

## Local app in this checkout

This repository is `DongHeeKw/paynship-dh2`. Run **`npm start app`** with Node 24+ on Linux. Open the printed URL (port **3002**) for the welcome scene and Products tab; use **`/dev/workspace`** for persistent fictional customers, credit, payments, delivery and support. The starter prints the checkout path, preserves sample data and excludes real backend credentials. `npm start` alone remains the production command.

Current fee: **15% of merchandise, no minimum**. Historical paid quotes are unchanged. [Welcome scene](components/home/README.md) · [Product catalog](features/storefront/README.md) · [Sample workspace](features/workspace/README.md) · [Reseller API](features/reseller/README.md).

한국 상품 URL을 받아 해외 고객 대신 구매하고 배송하는 서비스입니다. 초기 대상은 아시아권과 미국을 포함한 해외 고객이며, 배송 가능 여부는 상품과 도착국을 확인한 뒤 결정합니다.

URL·도착국 입력 → 로그인 없이 초기 확인·다음 단계 안내 → 로그인 → 배송지 저장·구매 요청 → 운영자 검토 → 견적·외부 결제 → 구매·입고·배송 현황 확인 순서로 사용합니다. 로그인 전 상품 분류·수량·옵션도 입력할 수 있습니다. 첫 확인은 URL 형식·지원 판매처·초기 제한을 안내하며 상품 실재·현재 가격·통관 가능성을 보증하지 않습니다. 기존 샘플 URL에는 수집 날짜가 있는 관찰 정보를 보여줍니다. 크림·코발트·코럴 색상의 Three.js 포장 스튜디오·비행기 홈과 이메일 우선 가입·로그인, 게스트 요청 예시·배송정보 설명을 제공합니다. WebGL 실패 시 SVG를 표시하며 장면은 실제 배송 상태가 아닙니다. 기존 대화형 AI와 과거 고객 대시보드는 제거된 상태입니다. **2027 V3 목표**는 AI 채팅을 복원하는 것이 아니라 로그인 사용자의 실제 주문·배송 현황을 우선 표시하는 고객 홈을 구현하는 것입니다. 이는 아직 미구현입니다.

처음 시작하면 [제품·로그인·DB 입문 안내](documents/Reference/BEGINNER_GUIDE.md)를 읽으세요. 이 안내는 `DongHeeKw/paynship-dh2`의 Vercel 화면, 로컬 `/dev/preview`, 기존 Supabase `/demo`를 구분합니다.

서비스 수수료는 **상품 소계의 15%, 최소 수수료 없음**입니다. `/purchase`에서 로그인 없이 가격을 입력해 상품+서비스 소계를 확인할 수 있습니다. 배송·보험·관세·세금·통관 비용은 별도이며 미확인 비용은 `Needs review`로 표시합니다. [가격 기준과 데이터 등록](documents/Features/Pricing/Spec.md)을 참고하세요. Google·Apple·Naver 로그인 UI를 제공하며 Apple/Naver는 외부 제공자 설정 전까지 비활성입니다.

## 로컬 실행

Node.js 24 LTS와 npm이 필요합니다. Docker와 AI API 키는 필요하지 않습니다.

```powershell
npm.cmd install
npm.cmd run dev
```

[http://localhost:3000](http://localhost:3000)을 엽니다. 로그인 전 URL 확인·안내는 DB와 Supabase Auth 프로젝트 설정 없이 사용할 수 있습니다. 실제 배송지 저장·구매 요청에는 인증·DB 설정이 필요합니다. Google OAuth 설정 없이 화면 흐름을 확인하려면 개발 서버를 종료한 뒤 다음과 같이 실행합니다.

```powershell
$env:PAYNSHIP_DEV_PREVIEW = '1'
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

[http://localhost:3000/dev/preview](http://localhost:3000/dev/preview)에서 가상 고객으로 배송 입력·요청·상세 화면을 확인합니다. 같은 탭에서 먼저 입력한 유효한 상품 초안은 한 번 읽어 이어가며, 없으면 빈 상품 입력으로 시작합니다. Yes24 예제는 직접 선택할 때만 입력됩니다. 미리보기 변경·주문·문의는 메모리에만 두므로 새로고침하면 초기화되고, 원래 공개 초안은 다시 읽을 수 있습니다. 실제 DB·발주·결제·배송에는 연결하지 않습니다. 개발 모드·명시적 플래그·로컬 host 조건을 모두 확인하며 production에서는 플래그와 관계없이 404입니다. 실제 계정 인증을 우회하는 기능은 없습니다. 실행 방법과 SQL 적용은 [실행 안내](documents/Reference/Deployment/DEPLOYMENT.md)를 따릅니다.

| 환경변수 | 용도 |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | 로컬에서는 `http://localhost:3000` |
| `PAYNSHIP_DEV_PREVIEW` | 개발 서버에서만 `1`로 가상 고객 화면 활성화; 서버 전용 |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth |
| `DATABASE_URL`, `DIRECT_URL` | 제한된 PostgreSQL 앱 연결; migration 관리자 연결은 별도 보관 |
| `PII_ENCRYPTION_KEY` | 배송·통관 정보 암호화용 32바이트 키, 64자리 hex |
| `ADMIN_SUPER_ADMINS`, `ADMIN_OPERATORS`, `ADMIN_VIEWERS` | DB isAdmin 계정의 서버 운영자 권한 설정 |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | 여러 서버가 공유하는 API 요청 제한 |
| `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_ACCESS_TOKEN`, `SHOPIFY_WEBHOOK_SECRET` | 외부 결제와 서명 webhook |

키와 실제 고객 데이터는 커밋하지 않습니다. Vercel·Tailscale을 각각 시험하는 Google 로그인 설정과 실제 DB 연결 확인 순서는 [배포·로그인·DB 점검 안내](documents/Reference/Deployment/DEPLOYMENT.md#두-배포-환경과-google-로그인)를 따릅니다. 실제 계정·DB·결제·배송 연결 검증과 운영 계약은 별도입니다.

## 구현 범위

- 허용 판매처의 HTTPS 상품 URL만 받으며 제출 시 해당 페이지를 가져오지 않습니다. URL 형식 확인과 실제 상품 확인은 구분합니다.
- 식품·식물·동물성 제품·의약품·주류·담배는 초기 사업 범위에서 제외합니다. 나머지도 운영자 검토가 필요합니다.
- 고객은 본인 요청만 조회하고 운영자는 서버에서 검증한 권한으로 처리합니다.
- 신규 배송정보는 암호화합니다. 카드 번호와 CVC는 받지 않으며 결제 제공자의 페이지를 사용합니다.
- 요청 크기, 계정별·전체 제출량, 활성 요청 수, 취소량을 제한하며 중복 제출·동시 상태 변경을 제어합니다.
- 자동 HS 분류·추정 관세·가짜 배송 완료를 사용하지 않습니다.

국가별 검증된 관세 자료, 실제 배송사 계약·gateway 연결, 환불·정산, 개인정보 보존·삭제 운영은 출시 전에 완성해야 합니다. [기능 상태](documents/Features/STATUS.md)에서 구현과 미연결 부분을 확인하세요.

## 유지보수

| 위치 | 책임 |
| --- | --- |
| `app/` | 화면·API 경로 |
| `lib/purchases/` | URL·배송정보·요청·검토·상태·결제·CS의 개별 모듈 |
| `lib/customs/` | 국가별 수취인 정보·형식 검사·검토 근거·출고 조건 |
| `lib/product-evidence/`, `data/samples/` | 운영자용 제한된 상품 증거 수집과 실제/오프라인 샘플 |
| `prisma/schema.prisma` | 신규 모델과 보존 중인 과거 모델 |
| `prisma/sql/` | 검토 후 적용할 신규 DB SQL |
| `tests/` | 권한·할당량·상태·통관 계산 검증 |
| `documents/` | 현재 제품·기능·운영 기준 |
| `docs/plans/` | 현재 작업 계획 |

```powershell
npm.cmd run type-check
npm.cmd run test:ci
npm.cmd run build
```

[제품 기준](documents/PRODUCT_SPECIFICATION.md) · [보안](documents/Reference/SECURITY.md) · [창고·배송·CS](documents/Reference/OPERATIONS.md) · [세금·통관](documents/Reference/TAX_AND_CUSTOMS.md)

다른 Linux 서버에서 저장소를 clone해 출시하는 절차는 [Linux 출시 실행서](documents/Reference/Deployment/LINUX_RELEASE.md)를 따릅니다. [국가별 수취인 요건](documents/Reference/COUNTRY_CUSTOMS.md)과 [상품 수집 샘플](data/samples/README.md)을 함께 확인하세요.

기존 AI·2-pane·54개국 자동 DDP 계획, 중복 문서 스냅샷과 Docker 개발 안내는 폐기했습니다. 남아 있는 과거 API 소스는 middleware에서 410으로 차단하고 과거 관리 화면은 새 구매 관리 화면으로 이동합니다. 과거 DB 데이터는 보존합니다.

## 주문에서 합배송 계획까지 — 로컬 컴파일러

[Step 2 실행·학습 안내](documents/2027/LEARNING_STEP_02_PLAN_COMPILER.md): 최대 4개 주문의 모든 그룹 조합, 부피무게/실중량·할증·포장·보관·통관 비용, 기한과 근거 만료를 검사한다. `/dev/consolidation`에서 6개 가상 시나리오를 바꾸면 고객 절감/대기와 운영자 계산 근거가 함께 바뀐다. 실제 운임/통관 승인·DB 입고·동의 저장·출고는 미연결이다. 원본 PNG는 보존했다.

## 실제 첫 화면 변경 — 2026-11-24

`npm start app` 후 `http://127.0.0.1:3002/`에서 세 탭을 확인한다: Paste a Link는 고객 URL과 원래 3D welcome, Discover Korea는 상품 사진과 간결한 카테고리 선택, How It Works는 구매 과정·배송·반품·FAQ 통합 가이드다. 두 탐색 탭에는 배송국가 선택이 없고, Discover Korea에는 검색·URL 입력·상점 디렉터리도 없다. 배송국가는 상품의 Request 버튼이나 고객 URL을 통해 이동한 `/purchase`에서 확인한다. 기존 cream/blue/coral 화면 디자인을 유지한다. 로그인 주문 요약은 인증된 본인 데이터에만 접근한다. 실제 3D 장면의 작은 poster가 먼저 보이고 첫 WebGL frame 후 interactive scene으로 전환한다. [Step 3 변경·검증·학습 안내](documents/2027/LEARNING_STEP_03_MAIN_COMMERCE_HOME.md) · [주문 단계의 배송국가](documents/2027/LEARNING_STEP_05_ORDER_COUNTRY.md).

로컬 화면이 예전 디자인이면 이 저장소에서 `npm start app`을 다시 실행하고 `http://127.0.0.1:3002/products`를 연다. 이 명령의 소스 스냅샷은 자동 갱신되지 않으며 다른 저장소나 배포 사이트는 변경하지 않는다.

Discover Korea를 바로 열려면 `npm start app discover`를 실행한다. 같은 격리된 미리보기를 새로 시작한 뒤 `/products`를 열고, Request 버튼의 이동 대상인 `/purchase`까지 컴파일·스크립트 검사를 마친 후 준비 완료를 알린다. 기본 `npm start app`은 계속 Paste a Link 홈을 연다.

## One backend verification command — 2026-12-02

Run `npm run verify:setup` once (Linux x64/Node 24+), then `npm run verify:backend` and `npm run verify:report`. The dashboard shows real local Auth/MFA and PostgreSQL checks, current blocked routes and an explicitly synthetic historical payment/delivery rehearsal. GitHub CI provides the job graph and evidence artifacts. No Jenkins server is required. [Harness guide](documents/Reference/Testing/BACKEND_HARNESS.md) · [Specialist prompts](documents/Reference/Testing/prompts/AGENT_PROMPTS.md). Passing sample tests do not certify real sales; the country-policy review is overdue and Mexico is outside intake.
