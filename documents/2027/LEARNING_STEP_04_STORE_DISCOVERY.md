# Step 4 — Discover Korea를 상품 중심으로 교정

2026-11-24 교정 · 2026-11-25 최종 검증 · 로컬 소스 구현 · production 배포 아님

## 고객이 기대한 결과

사용자는 이전에 브랜드/상점 확대를 요청했지만, 구현된 디렉터리를 거부하고 **검색, “Shop by category”, “Brands & stores”를 제거**하도록 정정했다. 이 최신 지시가 앞선 확장안을 대체한다. Discover Korea에 들어가면 기존 상품 사진과 구매 요청 동작이 먼저 보여야 한다. 원래 cream/blue/coral 디자인과 간단한 카테고리·목적국 선택은 유지한다.

## 두 참고 사이트를 실제로 확인한 결과

2026-11-24에 공개 페이지를 web reader와 Chromium으로 확인했다. 서버에서 읽은 텍스트만으로 동적 홈 구성을 판단하지 않았다.

| 참고 | 렌더링된 화면에서 확인 | 이번 적용 |
| --- | --- | --- |
| [Delivered Korea](https://www.delivered.co.kr/ko) | 캠페인 이미지와 실제 Olive Young/Weverse/Daiso 상품 선반. 사진·상품명·가격이 중심이며 브랜드 이름만 적힌 큰 디렉터리가 아님 | 상품 사진을 앞에 두고, 구매로 이어지는 기존 개별 listing을 유지 |
| [JD Global](https://global.jd.com/) | 간결한 카테고리 목록, 큰 캠페인 이미지, 이미지 중심 채널 블록 | 탐색 UI의 면적을 줄여 상품이 바로 보이도록 복원 |

JD의 최초 text reader 결과는 대부분 footer였다. 브라우저 렌더링을 확인한 후에만 위 레이아웃을 기록했다. 두 사이트에는 검색이 있지만 **PayNShip의 검색 제거 지시를 우선**한다. 경쟁사 로고/배너/가격/배송 혜택은 복제하지 않는다. 이 조사로 상품 feed, 판매 제휴 또는 해당 상품의 구매·통관 자격이 확보되는 것은 아니다.

## 이전 → 이후

| 거부된 화면 | 교정된 화면 |
| --- | --- |
| 검색 폼 → 큰 카테고리 타일 → 18개 브랜드/상점 → 상품 | 제목 → 간단한 카테고리·목적국 → 기존 상품 사진 |
| 한국어 상점명/판매처 검색 | 검색 UI와 필터 제거. 예전 `q` URL도 상품을 숨기지 않음 |
| 상품 없는 Clothing/Books 카테고리 | 실제 상품이 있는 5개 카테고리. 이전 directory-only bookmark는 All finds로 복귀 |
| 별도 상점 홈페이지로 이동 | 기존 개별 상품의 seller listing과 구매 검토 동작 유지 |

총 상품은 기존 8개이며 페이지당 4개다. beauty/stationery/home/accessories/K-pop 상품과 exact listing/옵션/수량/목적국 전달을 보존했다. 가격·옵션·원산지·도착국 검토 및 15% 수수료 안내는 상품별 정보와 하단 안내에 남겼다. 기존 승인 원본 PNG와 3D world는 변경하지 않았다.

## 코드와 TDD

고객 결과: **검색이나 상점 디렉터리를 거치지 않고 첫 화면에서 상품 사진을 볼 수 있고, 기존 카테고리·구매 검토 흐름을 계속 사용한다.**

1. RED: `tab-roles.test.tsx`에 검색/타일/디렉터리가 없다는 회귀, `pagination.test.ts`에 retired search가 상품을 숨기지 않는다는 회귀를 먼저 작성했다. 실제 실행에서 **2개 실패 / 15개 통과**: 검색 form이 아직 있고, 오래된 검색 URL이 상품 0개를 반환했다.
2. GREEN: `ProductCatalog.tsx`에서 세 블록을 제거하고 `pagination.ts`의 검색 필터·URL 생성을 제거했다. **17개 통과**를 확인했다.
3. REFACTOR: 사용하지 않는 `CategoryBrowse`, `CategoryArtwork`, `StoreDirectory`, CSS, store dataset과 전용 검색 테스트를 제거했다. 상품 근거·보안 allowlist·구매 로직은 보존했다.
4. `e2e/store-discovery.spec.ts`는 제거된 UI, 첫 viewport의 실제 상품 사진, 검색/카테고리 이전 bookmark, 목적국 handoff를 검증한다. 기존 `commerce-home` 검색 시나리오는 제거된 검색 대신 새 동작을 검증하며 나머지 탭/guide/URL 회귀는 유지한다.

핵심 파일:

- `features/storefront/products/ProductCatalog.tsx`: 상품 표시와 카테고리/목적국 선택.
- `features/storefront/products/products.css`: 작은 화면에서 제목/controls의 간격을 줄여 첫 viewport에 상품 사진 표시. 기존 색상과 outlined controls 유지.
- `features/storefront/catalog/pagination.ts`: 순수 카테고리/페이지 선택. 예전 검색 값은 무시.
- `features/storefront/catalog/categories.ts`: 상품이 있는 다섯 선반과 All finds.
- `features/storefront/products/useProductDraft.ts`: 변경하지 않은 공통 구매 검토 전달.

학습: **카테고리(category)**는 고객의 탐색 분류, **상품 참조(listing reference)**는 구매 검토할 정확한 판매 페이지, **수입 적격성(eligibility)**은 실제 근거로 별도 검증할 상태다. 상점 홈페이지 링크 수가 늘어도 구매 가능한 상품 수가 늘어난 것은 아니다.

## 실행 방법

```bash
npm start app
# http://127.0.0.1:3002/products
# 검색/Shop by category/Brands & stores 없이 상품 사진 확인
# Category → Stationery → Ship to Japan → Request ICONIC notebook
# 구매 폼의 정확한 YES24 URL과 JP 확인
# /products?q=not-a-product 에도 상품이 보이는지 확인
npx vitest run components/site/__tests__/tab-roles.test.tsx features/storefront/catalog/__tests__/pagination.test.ts
npx playwright test --config scripts/ci/consolidation.playwright.config.ts
```

## 실제 검증

- RED: 2개 실패 / 15개 통과. GREEN: 2개 파일 / **17개 통과**.
- `npm run test:ci`: **77개 파일 / 710개 통과**, 기존 인증/소유권/정책/보안 회귀 포함. 이전 716개에서 폐기한 store-only 테스트 6개를 제거한 수치다.
- `npm run build`, `npm run type-check`, `npm run lint`, `npm run docs:check`, `git diff --check`: 통과. 기존 `lib/admin/cache.ts:247` unused directive 경고 1개.
- 최종 mobile 교정/재검증: **5개 assertion 시나리오 통과 (1.3분)**. URL 목적국 전달, 통합 guide/redirect, 첫 viewport 상품 사진, 카테고리/history, 이전 store bookmark와 exact draft를 포함한다. `.last-run.json`은 `passed`, 실패 목록 없음. 실행 도구는 완료 보고 후 종료 코드 143을 반환하여 assertion 통과와 명령 종료 상태를 구분한다. 초기 desktop 12개와 mobile 기존 통과/교정 재검증을 합쳐 **24개 고유 시나리오의 통과를 관찰**했다. 한 번의 combined 명령이 정상 종료했다고 주장하지 않는다.
- Mobile CSS 교정 후 `npm run build`: 종료 코드 0. `PAYNSHIP_NO_OPEN=1 npm start app`: 종료 코드 0, 15개 browser script readiness 확인. `http://127.0.0.1:3002/products`에서 최신 화면을 제공하며 sample data를 보존하고 production DB에 접근하지 않았다.
- 기존 catalog 회귀: 375/768/1024/1440px responsive, 사진/페이지/history, 키보드 category/draft **3개 통과**. 8개 고객 페이지를 순회하는 palette 검사는 첫 실행에서 전체 30초 제한을 넘겼고, 페이지 컴파일 후 변경 없는 재실행은 **1개 통과 (26.3초, 종료 코드 0)**였다. 위 24개와 합쳐 최종적으로 **28개 고유 browser 시나리오 통과를 확인**했다. 실행 실패/재개 이력은 아래처럼 보존한다.
- Browser 실행 환경 이력: 최초 combined 명령은 desktop 12개와 mobile 첫 시나리오 통과 후 종료 코드 143으로 끝났다. 남은 3102 server로의 재개는 포트 충돌, 이후 navigation/request timeout 12개로 실패했다. 해당 task snapshot 경로와 PID를 확인해 중지했고, readiness를 검사하는 sample launcher로 최신 소스를 다시 띄워 동일 assertion을 검증한다. 이 실패들을 제품 기능의 통과로 집계하지 않는다.
- 새 sample mobile 검사에서 9개 통과 / 3개 실패를 확인했다. 첫 사진의 viewport ratio가 0인 실패는 실제 작은 화면 레이아웃 문제라서 mobile 간격과 toolbar 배치를 수정했다. 기존 URL 경로는 실패 캡처에 정확한 URL/CN이 보였으며, guide 경로는 server log에 최초 컴파일 20초/응답 22초가 기록됐다. timeout이나 assertion을 완화하지 않고 최종 화면과 해당 경로를 재검증하여 위 5개 통과를 확인했다.
- Hosted CI, 실제 backend/provider/결제/통관/production 배포: 이번 교정에서 NOT RUN.

최종 화면: [desktop](assets/screenshots/discover-merchandise-desktop.png) · [mobile](assets/screenshots/discover-merchandise-mobile.png). Desktop 스타일은 보존했고 mobile은 제목과 controls 간격을 줄였다. 아래의 이전 시안 이미지와 구분한다.

## 폐기된 디렉터리 이력

이번 교정 전 시안은 18개 상점/7개 카테고리·검색을 추가했고 716개 unit/30개 browser 시나리오가 통과했지만, 사용자가 화면 방향을 거부했다. 테스트 통과는 제품 방향의 승인을 뜻하지 않는다. [이전 desktop](assets/screenshots/store-discovery-desktop.png) · [이전 mobile](assets/screenshots/store-discovery-mobile.png)은 **현재 화면이 아닌 폐기된 이력**이다.

## Subsequent country correction — 2026-11-29

[Step 5](LEARNING_STEP_05_ORDER_COUNTRY.md) supersedes this step's browse destination control. Both entry tabs now defer country to the order. The merchandise screenshots have been refreshed to the final no-destination view. [The detailed MD follow-up](MD_REFERENCE_RESEARCH_AND_ASSORTMENT.md) separates actual catalog gaps from a proposed assortment; no new merchandise feed is claimed.
