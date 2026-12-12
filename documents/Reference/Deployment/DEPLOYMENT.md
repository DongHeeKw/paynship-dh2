# 로컬 실행·배포

## One local entry point — 2026-11-18

Use the **paynship-dh2** checkout. With Node 24+ and Linux user services:

```bash
npm install
npm start app
```

The launcher prints its absolute workspace root and opens `http://127.0.0.1:3002`. Use `npm start app discover` to refresh the same preview and open `http://127.0.0.1:3002/products` directly. The optional `discover` selector only chooses this fixed local page; arbitrary URL/extra options are rejected. Persistent fictional accounts, credit, payments, delivery and support are at `/dev/workspace`. Re-running preserves sample data and creates a fresh source snapshot. Both entry commands warm `/purchase` and verify its stable browser scripts before announcing readiness, so the product Request action starts with a compiled order page. `npm start` without `app` still starts the production build. Other platforms can use `npm run dev`; the isolated starter requires Linux.

The dedicated unit is `paynship-dh2-sample-preview.service`; stop it with `systemctl --user stop paynship-dh2-sample-preview.service`. Source snapshots under `.tools/` are ignored and excluded from source tests/type checking. They exclude real environment files and disable provider credentials. No old-repository service or production process is replaced.

If Discover Korea still shows “Ship to / Choose your destination,” first confirm the running checkout and URL. The current source has only the category selector on `/products`; destination selection belongs to `/purchase`. Run `npm start app` from this checkout and open `http://127.0.0.1:3002/products`. On the owner's workstation, port 3000 has served a different checkout. The local sample is a transient user service: rerun the launcher if it is stopped, and after source edits to refresh its snapshot. Restarting it preserves existing fictional workspace data and does not update a public deployment.

On 2026-12-06 the owner identified `https://paynship-ochre.vercel.app/` as the affected screen. Direct browser inspection confirmed the old selector on both `/` and `/products`; the current port 3002 preview has no browsing selector. GitHub `main` was still `4457b8d`, with a successful Vercel status, while the country-removal work was on `codex/backend-evidence-20261202`. Do not treat a branch push or localhost screenshot as a public-site fix. Verify both hosted routes after an authorized production update.

`npm run predeploy:check -- --with-lint` runs lint, types, docs, behavioral tests, launcher isolation/readiness tests, sample persistence tests, extraction tests and build. Passing source checks is not production release approval.

변경일: 2026-10-12. 현재 Windows는 로컬 개발 환경입니다. 다른 Linux 서버의 도메인·DNS·clone·DB·TLS·systemd 출시는 [Linux 출시 실행서](LINUX_RELEASE.md)를 따릅니다. 이 작업에서는 원격 서버 배포·DB 변경을 실행하지 않았습니다.

## 화면 실행

Node.js 24 LTS에서 다음을 실행합니다. Next.js 앱만 실행하며 Docker·AI 키·스크래퍼 worker는 필요하지 않습니다.

```powershell
npm.cmd install
npm.cmd run dev
```

[http://localhost:3000](http://localhost:3000)을 엽니다. 로그인 전에 URL·도착국의 초기 확인과 구매 절차를 안내하며, 이 공개 화면에는 DB와 Supabase Auth 프로젝트 설정이 필요하지 않습니다. 실제 API 데이터에는 Supabase/Auth·DB·새 테이블과 암호화 키가 필요합니다.

## 로그인 설정 없이 고객 화면 확인

Google OAuth를 준비하지 않고 화면을 확인하려면 현재 개발 서버를 `Ctrl+C`로 종료하고 같은 PowerShell에서 실행합니다. 실제 `.env`를 바꾸지 않아도 됩니다.

```powershell
$env:PAYNSHIP_DEV_PREVIEW = '1'
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

[http://localhost:3000/dev/preview](http://localhost:3000/dev/preview)을 엽니다. 가상 고객으로 URL·도착국·배송 입력·요청 목록·상세·문의 화면을 확인할 수 있습니다. 먼저 홈이나 `/purchase`에서 입력한 유효한 같은 탭 상품 초안은 마운트 후 한 번 읽어 복원하며, 없으면 빈 입력으로 시작합니다. Yes24 예제는 직접 선택할 때만 입력됩니다. 원래 공개 초안을 수정·삭제하지 않고 이후 편집은 메모리에만 저장합니다. 화면 이동 중 편집 값을 유지하고 새로고침하면 변경·생성 주문·문의가 초기화되어 원래 공개 초안을 다시 읽습니다. 샘플 2개를 포함해 최대 요청 20개·요청당 미해결 문의 3개를 제한하고 가상 배송 예시는 `SAMPLE_ONLY`로 표시합니다. 실제 고객 주소·통관 식별번호를 넣지 않습니다. DB·외부 결제·발주·배송 연결과 인증 세션 발급은 수행하지 않습니다. 진입·종료는 전체 페이지 이동을 사용합니다.

상품 확인 영역은 URL에서 파싱한 판매처·판매점 식별자·상품 번호·정규 주소와 날짜가 있는 기존 수집 결과를 구분합니다. Naver Brand 예제 `kinox/products/5912828061`은 robots 정책에 막힌 수집 기록이므로 상품명·가격·통관 정보는 표시할 수 없습니다. URL을 입력하는 동작이 상품 페이지 실시간 수집을 뜻하지는 않습니다.

서버가 development 모드이고 `PAYNSHIP_DEV_PREVIEW=1`이며 요청 host가 localhost/loopback일 때만 사용할 수 있습니다. production은 플래그와 관계없이 404입니다. 로컬 서버를 위처럼 127.0.0.1에 바인딩하고 외부 터널·프록시로 공유하지 않습니다. `/dev-login`을 다시 활성화하거나 실제 API의 인증을 생략하지 않습니다.

미리보기를 끄려면 서버를 종료한 뒤 현재 PowerShell의 변수를 제거하고 다시 실행합니다.

```powershell
Remove-Item Env:PAYNSHIP_DEV_PREVIEW -ErrorAction SilentlyContinue
npm.cmd run dev
```

`.env` 또는 `.env.local`에 플래그를 직접 설정했다면 해당 값도 `0`으로 변경해야 합니다. 이 플래그는 서버 전용이며 `NEXT_PUBLIC_` 접두사를 붙이지 않습니다. 실제 로그인 화면은 이메일·Google과 설정 후 활성화되는 Apple·Naver를 제공합니다. 실데이터 시험에는 Supabase 인증 세션·DB·암호화 키 설정이 필요합니다.

## 환경

`.env.example`을 기준으로 `.env` 또는 `.env.local`에 입력합니다. 실제 비밀번호·키는 커밋하지 않습니다.

| 변수 | 요구 |
| --- | --- |
| `DATABASE_URL` | 앱 PostgreSQL 연결 |
| `DIRECT_URL` | 제한된 런타임 DB 연결; production migration 관리자 연결은 별도 libpq 파일 |
| `NEXT_PUBLIC_APP_URL` | 정확한 앱 origin, 로컬은 `http://localhost:3000` |
| `PAYNSHIP_DEV_PREVIEW` | 선택 사항, development·loopback에서 `1`일 때만 가상 UI; 서버 전용 |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth 프로젝트 |
| `NEXT_PUBLIC_APPLE_AUTH_ENABLED` | Apple 연결 검증 후 `true`로 계정 버튼 활성화; 변경 후 재빌드 필요 |
| `NEXT_PUBLIC_NAVER_AUTH_ENABLED` | Naver 연결 검증 후 `true`로 계정 버튼 활성화; 변경 후 재빌드 필요 |
| `NAVER_AUTH_ENABLED` | 서버 전용, `true`로 `/auth/naver/userinfo` 활성화; production Redis 필요 |
| `PII_ENCRYPTION_KEY` | 64자리 hex, 서버 전용·안전한 보관과 백업 |
| `ADMIN_SUPER_ADMINS`, `ADMIN_OPERATORS`, `ADMIN_VIEWERS` | DB isAdmin 계정의 이메일 또는 ID, CSV |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | production에서 필수 |
| `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_ACCESS_TOKEN`, `SHOPIFY_WEBHOOK_SECRET` | 결제 기능에 필수, 서버 전용 |
| `SHOPIFY_API_VERSION` | 현재 결제 구현의 pinned 버전 `2026-07` |
| `SHIPPING_WEBHOOK_SECRET` | 실제 배송사 gateway와 공유하는 서버 비밀 |

`instrumentation.ts`는 production 시작 시 `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 중 하나라도 비어 있으면 앱을 시작하지 않습니다. `.env`는 해당 컴퓨터에서만 읽히며 Vercel에 자동 업로드되지 않으므로 Vercel Dashboard → Project → Settings → Environment Variables에 이 세 변수를 Production 대상으로 각각 설정한 뒤 새 deployment를 만듭니다. Vercel Preview 환경도 쓸 경우 Preview 대상에도 별도 설정합니다. 서버가 뜬 다음 production 운영 점검을 통과하려면 `npm run ops:check -- production`에서 안내하는 DB·암호화·Redis·운영자·Shopify 등 추가 설정도 필요합니다.

새 암호화 키를 발급했다면 기존 암호문은 이전 키 없이는 읽을 수 없습니다. 이미 저장한 고객정보가 있는 환경의 키를 임의로 교체하지 않습니다.

### 두 배포 환경과 Google 로그인

Vercel과 Tailscale 서버는 서로 다른 배포 환경입니다. 두 주소를 번갈아 시험할 때는 각 환경의 `NEXT_PUBLIC_APP_URL`을 그 환경에서 실제로 접속하는 origin으로 설정합니다. 이 앱은 production OAuth 복귀 주소를 이 값에서 만들기 때문에, Tailscale 서버에 Vercel 주소를 넣으면 로그인이 끝난 뒤 다른 사이트로 이동합니다.

| 환경 | `NEXT_PUBLIC_APP_URL` 예시 |
| --- | --- |
| Vercel | `https://paynship-ochre.vercel.app` |
| 기존 Tailscale 주소 | `http://100.106.125.36:3001` |
| 로컬 개발 | `http://localhost:3000` |

Tailscale 주소는 tailnet 안에서만 접근 가능하고 위 예시는 HTTP입니다. 계정 UI는 일반 HTTP IP에서 이메일·소셜 로그인 입력과 동작을 막으므로 로그인에는 tailnet에서 HTTPS를 활성화하고 Tailscale Serve가 제공하는 HTTPS 도메인을 사용하세요. Google의 Web OAuth는 일반적으로 HTTPS origin을 요구하며 raw HTTP IP는 허용되지 않을 수 있습니다. HTTPS origin을 쓰기로 바꾸면 `NEXT_PUBLIC_APP_URL`, Supabase 허용 URL, Google origin에 동일한 새 origin을 반영합니다. 두 서버를 동시에 운영할 경우 각 서버에 서로 다른 환경변수를 설정하고 각각 재시작·재배포합니다. `.env` 파일을 서로 덮어쓰거나 한 서버에서 두 앱 설정을 공유하지 않습니다.

1. **Google Cloud Console**에서 Google Auth Platform 프로젝트를 선택하거나 새 프로젝트를 만듭니다. Branding에 표시할 앱 이름과 지원 이메일을 설정합니다. 테스트 단계에서는 Audience를 External로 두고 본인 Google 계정을 Test users에 추가합니다. 테스트가 끝나고 누구나 로그인해야 할 때만 공개 전환과 필요한 Google 검증을 검토합니다.
2. **Google Cloud Console → Clients**에서 OAuth client를 만들고 앱 종류로 **Web application**을 선택합니다. Authorized JavaScript origins에는 실제 HTTPS Vercel origin과, Tailscale Serve HTTPS를 쓰는 경우 그 HTTPS origin을 각각 추가합니다. localhost를 쓰는 개발 환경은 `http://localhost:3000`도 추가합니다. origin에는 경로나 callback path를 넣지 않습니다.
3. 같은 Google OAuth client의 **Authorized redirect URIs**에는 Google/Supabase 안내에 표시되는 Supabase callback 하나를 등록합니다: `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`. Google의 redirect URI는 앱의 `/auth/callback` 주소가 아닙니다. Google Client ID와 Client Secret을 복사합니다.
4. **Supabase Dashboard → Authentication → Sign In / Providers → Google**에서 Google provider를 활성화하고 Client ID와 Client Secret을 입력해 저장합니다. Client Secret은 Supabase에만 입력하며 `NEXT_PUBLIC_` 변수나 저장소에 넣지 않습니다.
5. **Supabase Dashboard → Authentication → URL Configuration**에서 Site URL을 주로 사용할 정식 HTTPS 주소로 설정합니다. Additional Redirect URLs에는 실제로 시험할 정확한 callback URL을 각각 추가합니다:
   - `https://paynship-ochre.vercel.app/auth/callback`
   - `https://<tailnet-hostname>/auth/callback` (Tailscale Serve HTTPS를 준비한 경우; 일반 HTTP IP 로그인은 차단됨)
   - `http://localhost:3000/auth/callback` (로컬 시험용)
   HTTPS Tailscale Serve 주소를 준비했다면 HTTP IP 대신 `https://<tailnet-hostname>/auth/callback`을 등록합니다. Vercel preview URL을 쓸 때는 필요한 preview 도메인만 제한된 pattern으로 추가하고, 전체 URL에 대한 광범위한 wildcard는 피합니다.
6. 두 앱 환경에 올바른 `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 각각 설정되어 있는지 확인하고 해당 서버를 재배포하거나 재시작합니다. 공개 anon/publishable key는 앱에 쓰지만 `service_role` key와 DB 암호는 브라우저 환경변수로 절대 노출하지 않습니다.
7. 각 HTTPS 주소에서 `/signup`의 이메일 가입·확인 메일·`/login`의 이메일 로그인과 **Continue with Google**을 각각 시험합니다. 동의 화면에서 본인 테스트 계정을 선택한 뒤 같은 주소의 앱으로 돌아오고 로그인 상태가 보이는지 확인합니다. callback으로 돌아왔는데 교환이 실패하면 로그인 화면이 오류와 제공자/redirect 설정 확인 안내를 표시합니다. 실패하면 주소창·Google/Supabase 오류 문구, Supabase Auth Logs, Vercel Function Logs 또는 Tailscale 서버 로그를 확인합니다. 로그인 redirect URI 불일치는 보통 Google Client의 Supabase callback 누락, origin 불일치는 Google Authorized JavaScript origins 누락, 로그인 후 잘못된 호스트로 이동하는 증상은 해당 서버의 `NEXT_PUBLIC_APP_URL` 불일치입니다.

Apple·Naver는 아래 별도 설정을 마친 후 활성화합니다. UI에서 세 제공자를 볼 수 있어도 비활성 버튼은 연결 완료를 의미하지 않습니다.

Supabase Auth와 앱 PostgreSQL은 서로 다른 확인 대상입니다. Auth health `HTTP 200`은 Supabase Auth endpoint에 도달했다는 뜻일 뿐, DB 연결·스키마·로그인 사용자의 앱 `users` 행을 증명하지 않습니다. 이 프로젝트는 소셜 로그인 시 Supabase Auth 사용자를 만들고, 앱 DB의 `users` 행은 배송 프로필 저장 등 DB 작업을 처음 수행할 때 생성합니다. 따라서 로그인만 한 직후 `public.users` 행이 없는 것은 예상된 동작입니다.

DB를 실제로 확인할 때는 먼저 Supabase Dashboard → **SQL Editor**에서 읽기 전용 쿼리만 실행합니다:

```sql
select current_database() as database_name, current_user as database_role, now() as checked_at;
select to_regclass('public.users') as users_table,
       to_regclass('public.delivery_profiles') as delivery_profiles_table,
       to_regclass('public.purchase_requests') as purchase_requests_table;
```

첫 쿼리가 성공하면 SQL Editor가 선택한 DB에는 접속한 것입니다. 둘째 쿼리에서 `null`인 테이블이 있으면 그 테이블은 아직 생성되지 않은 것이므로 DB SQL 적용 상태를 확인합니다. 이 쿼리는 데이터 행을 읽거나 바꾸지 않습니다. SQL Editor 연결 성공만으로 웹 서버의 `DATABASE_URL`이 올바르다고 결론 내리지는 않습니다.

실제 앱 스키마를 아직 설치하지 않은 상태에서 DB와 화면을 체험하려면, [2026-11-08-demo-data.sql](../../../prisma/sql/2026-11-08-demo-data.sql)만 Supabase Dashboard → SQL Editor에서 검토 후 실행할 수 있습니다. 이 별도 SQL은 `demo_products`, `demo_customers`, `demo_shipments` 세 테이블에 허구 데이터만 저장하고 anon/authenticated의 읽기만 허용합니다. `/demo`는 이 테이블을 읽습니다. 이는 전체 앱 DB 초기화가 아니며 Supabase Auth 사용자·실제 `users`·구매 요청·결제·운송장을 생성하지 않습니다. demo 테이블은 synthetic 데이터만 공개하므로 개인 정보나 실제 주문 데이터를 추가하지 않습니다. 웹 코드의 새 배포가 `/demo`를 제공합니다.

웹 서버가 실제로 사용하는 DB 연결은 운영자 계정으로 앱의 `/api/health?deep=true`를 호출해 확인합니다. 예상 결과는 HTTP 200 및 `checks.database: true`입니다. 이 endpoint는 운영자 인증과 production 요청 제한 설정이 필요하고 DB에 `SELECT 1`만 실행합니다. 일반 사용자나 인증되지 않은 상태의 401/403은 DB 장애 판정이 아닙니다. 로그인 직후 Supabase Dashboard → **Authentication → Users**에서 시험 계정이 생겼는지 확인하고, 앱 DB의 행은 프로필 저장 후에만 확인합니다. 아직 실제 개인정보를 입력하지 말고, 테스트 계정으로 실행하며 DB 변경 전 백업·검토 없이 SQL `INSERT`/`UPDATE`/`DELETE`, `db push`, migration을 실행하지 않습니다.

Vercel은 HTTP 500이어도 Tailscale의 HTTP 200 응답과 독립된 배포입니다. `Failed to prepare server ... Missing required environment variables: DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY` 로그는 서버 시작 설정 오류입니다. 이 경우 세 변수를 Vercel Dashboard → Project → Settings → Environment Variables에서 **Production**에 추가하고 `NEXT_PUBLIC_APP_URL=https://paynship-ochre.vercel.app`도 설정한 뒤 새 production deployment를 생성합니다. 공유한 `.env`의 `DATABASE_URL`은 URL 형식 검사에 실패했으므로 그대로 복사하지 말고 Supabase Dashboard의 Connect에서 올바른 PostgreSQL runtime connection string을 다시 복사하세요. DB 비밀번호가 URL 안에 있으면 URL encoding이 필요합니다. Supabase Auth URL·anon key는 해당 프로젝트의 올바른 값을 사용하되 service role key는 넣지 않습니다.

Build Logs가 아니라 Runtime Logs에 위 오류가 있으면 소스 코드 빌드 실패가 아니라 환경변수 누락으로 프로세스가 시작되지 않은 것입니다. Vercel 환경변수 변경은 이미 생성된 deployment에 소급 적용되지 않으므로 반드시 새 배포가 필요합니다. Vercel Dashboard에서 해당 deployment의 **Runtime Logs / Build Logs**를 열어 첫 예외와 누락 환경변수를 확인하고, Tailscale 서버 설정과 별도로 점검합니다. 로그를 공유할 때 URL·토큰·쿠키·DB 주소·Google Client Secret은 가리고 오류 메시지와 환경변수 이름만 공유합니다.

서버 DB 계정은 신뢰된 앱 역할이고 browser anon/authenticated 역할에는 앱 테이블 권한을 주지 않습니다.

### Apple·Naver 연결 (2026-11-12)

Google은 위 설정을 유지합니다. Apple·Naver 버튼은 기본적으로 비활성이고 준비 중 안내를 표시합니다. 먼저 테스트 환경의 제공자 설정을 완료한 뒤 해당 환경의 공개 플래그를 `true`로 설정하고 재배포하여 시험합니다. 플래그만 설정해도 외부 계정이 연결되는 것은 아닙니다. 실제 Google·Apple·Naver 로그인이나 관리자 콘솔 설정은 이 코드 변경으로 수행하지 않았습니다.

**Apple:** Apple Developer에서 Sign in with Apple을 켠 App ID와 연결된 웹 Services ID를 준비합니다. Services ID의 웹 도메인에는 Supabase 프로젝트 도메인, Return URL에는 Supabase callback을 등록합니다. 서명 `.p8` 키·Key ID·Team ID로 만든 client secret과 Services ID를 Supabase Apple provider에 설정합니다. 웹 Services ID를 Client IDs의 첫 항목으로 둡니다. secret은 만료 전에, 늦어도 6개월마다 교체하고 `.p8`은 별도로 안전하게 보관합니다. Hide My Email을 시험하고 이메일 relay용 발신 도메인도 설정합니다. 이후 Vercel의 해당 환경에 `NEXT_PUBLIC_APPLE_AUTH_ENABLED=true`를 추가해 재배포합니다. [Supabase Apple 설정](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple)

**Naver:** Naver Developers에 로그인 앱을 등록하고 제공 정보에서 이메일을 필수로 요청합니다. Supabase Auth Providers → New Provider → Manual configuration에서 다음 설정을 사용합니다:

| 항목 | 값 |
| --- | --- |
| Provider type / identifier | OAuth2 / `custom:naver` |
| Client ID / Client Secret | 해당 Naver 앱의 값; Supabase에만 저장 |
| Authorization URL | `https://nid.naver.com/oauth2/authorize` |
| Token URL | `https://nid.naver.com/oauth2/token` |
| UserInfo URL | `https://<실제-앱-호스트>/auth/naver/userinfo` |
| Scopes | `openid`, `profile` |
| PKCE | 활성화 유지 |
| Email optional | 비활성화 (`false`) |

Supabase 생성 화면에 표시된 **Callback URL**을 그대로 Naver 앱의 Callback URL에 등록합니다. 이 URL은 앱의 `/auth/callback`이나 `/auth/naver/userinfo`와 역할이 다릅니다. Naver의 사용자 동의 항목과 앱 검수·테스터 설정도 완료합니다. Supabase custom provider 구성과 Naver endpoint/동의 기준은 [Supabase](https://supabase.com/docs/guides/auth/custom-oauth-providers), [Naver discovery](https://nid.naver.com/.well-known/openid-configuration), [Naver 로그인 개발 가이드](https://developers.naver.com/docs/login/devguide), [프로필 API](https://developers.naver.com/docs/login/profile/profile.md), [앱 검수](https://developers.naver.com/docs/login/verify/verify.md)를 확인합니다.

Naver 원본 프로필은 중첩 구조이고 이메일 확인 여부를 증명하지 않으므로 위 앱 adapter를 사용합니다. Naver OIDC ID token만으로 이 앱의 이메일 요건을 충족한다고 가정하지 않습니다. adapter는 Supabase 서버에서 접근 가능한 HTTPS 배포에 있어야 하며 Vercel Deployment Protection이나 사설 tailnet으로 차단된 주소를 사용하면 로그인할 수 없습니다. endpoint를 먼저 배포하고 테스트 환경에 서버 `NAVER_AUTH_ENABLED=true`와 공유 Redis 두 변수를 구성합니다. 이후 `NEXT_PUBLIC_NAVER_AUTH_ENABLED=true`로 재배포해 로그인·이메일 확인을 시험합니다. 공개 운영 환경은 이 시험을 마친 뒤 켭니다. Naver Client Secret이나 Apple `.p8` 키는 Vercel 공개 변수·Git·브라우저에 넣지 않습니다.

**확인 메일:** Supabase Email provider의 **Confirm email을 켠 상태로 유지**하고 SMTP를 설정합니다. Auth → Email Templates → Confirm signup의 확인 링크를 아래처럼 변경합니다. 이 링크는 Naver에서 처음 받은 미확인 이메일과 이메일 가입 모두에 사용됩니다. `Site URL`은 이 환경의 정식 HTTPS origin이어야 합니다. Preview 시험은 별도 테스트 Supabase 프로젝트와 해당 Site URL을 사용하는 것이 안전합니다.

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email&amp;next=/orders">Confirm email</a>
```

Supabase 허용 redirect에도 해당 앱의 `/auth/confirm`을 추가하고 기존 `/auth/callback`을 유지합니다. `/auth/confirm`은 Supabase `verifyOtp`와 서버 `getUser()`로 확인한 후 허용된 내부 화면으로 이동합니다. provider가 `provider_email_needs_verification`을 반환하면 메일 확인 안내가 표시됩니다. 메일 확인을 생략하거나 `email_verified`를 강제로 `true`로 바꾸지 않습니다. 상품 초안은 원래 브라우저 탭에 남으므로 확인 후 그 탭으로 돌아옵니다. [Supabase 서버 이메일 확인 안내](https://supabase.com/docs/guides/auth/server-side/nextjs)

각 제공자에서 성공·동의 거절·만료 링크·원래 사이트 복귀를 시험합니다. Naver 신규 계정은 확인 메일 전 private API가 거절되고 확인 후에만 접근 가능한지 확인합니다. Apple은 이메일 숨기기 계정도 시험합니다. 같은 이메일의 기존 계정이 있을 때는 Supabase의 실제 계정 연결 결과를 확인하고 앱 코드에서 이메일만으로 계정을 병합하지 않습니다. 이메일 가입과 Google 로그인도 재검사합니다.

## DB SQL 적용

신규 SQL: [2026-10-11-purchase-flow.sql](../../../prisma/sql/2026-10-11-purchase-flow.sql). 원격 DB 변경은 이 작업에서 자동 실행하지 않습니다.

백업과 현재 스키마를 확인한 뒤 SQL을 검토하고 관리자가 적용합니다. SQL은 새 6개 테이블과 인덱스·제약·RLS를 만들고 기존 앱 테이블의 browser role 권한도 차단합니다. 기존 인증 trigger와 실제 server DB role의 권한을 함께 확인하세요.

`prisma db push`만 실행하면 SQL의 RLS·권한 차단이 적용되지 않습니다. 적용 여부는 실제 DB에서 확인해야 합니다. 첫 적용용 SQL이므로 이미 적용한 DB에 무조건 재실행하지 않습니다.

런타임 `.env`의 제한된 앱 계정으로 DDL을 실행하지 않습니다. 관리자에게 별도로 제공한 migration 연결 또는 Supabase SQL editor에서 검토한 SQL을 적용합니다. Linux에서는 출시 실행서의 libpq service·checksum ledger 실행기를 사용합니다. URL·키를 CLI 인자나 화면 출력에 노출하지 않습니다. 적용 뒤 로컬에서는 `npm.cmd run db:generate`로 client만 생성합니다.

DB 대상이 원격이면 SQL 적용도 원격 변경입니다. 적용 후 새 요청을 생성하고 다른 계정의 요청 조회·직접 REST 접근이 차단되는지 확인합니다.

## 검증·출시

```powershell
npm.cmd run type-check
npm.cmd run test:ci
npm.cmd run build
npm.cmd run docs:check
npm.cmd run ops:check -- development
```

production 환경 점검은 `npm.cmd run ops:check -- production`입니다. 실제 비밀값을 출력하지 않습니다.

`npm.cmd run predeploy:check`는 type-check·docs·unit tests·오프라인 상품 증거 테스트·build를 순서대로 실행합니다. GitHub CI는 임시 PostgreSQL 16에 검증된 과거 baseline과 신규 SQL을 적용하고, [DB smoke](../../../scripts/security/db-smoke.sql)로 RLS·브라우저 차단·런타임 최소 권한을 검사합니다. CI용 합성 데이터는 transaction rollback하며 실제 고객 DB에 이 테스트를 실행하지 않습니다. 실제 CI 통과 여부는 해당 commit의 Actions 결과로 확인합니다.

- production은 Redis가 없거나 요청 제한기가 실패하면 일반 API를 503으로 차단합니다.
- TLS·CSP·CSRF·신뢰 프록시 IP·WAF와 배포된 보안 헤더를 확인합니다.
- Shopify orders/paid를 `/api/webhooks/purchases`에 등록하고 서명·금액·중복·만료·timeout을 시험합니다.
- 실제 배송 adapter를 `/api/webhooks/shipping`에 연결하고 재전송·역순·예외 이벤트를 시험합니다.
- 나라·품목별 관세 근거, 창고 계약, 환불·정산, 개인정보 보존·삭제·키 복구를 완료합니다.
- ZAP의 비로그인 검사와 인증된 계정·운영자 API 검사, 실제 DB 동시 요청 시험은 별도입니다.

[운영](../OPERATIONS.md) · [보안](../SECURITY.md) · [기능 상태](../../Features/STATUS.md)


## paynship-dh2 첫 화면·계정 배포 (2026-11-12)

Git/Vercel 연결 저장소는 `DongHeeKw/paynship-dh2`인지 확인합니다. Three.js `three`와 개발용 `@types/three` 의존성을 lockfile에 추가했으며 기존 `prisma generate && next build`를 사용합니다. Vercel 설정·기존 Supabase demo SQL·DB schema를 변경하지 않습니다. 홈 장면은 외부 CDN이나 추가 환경변수를 요구하지 않습니다.

Vercel에서 `/`, `/purchase`, `/orders`, `/settings/delivery`, `/login`, `/signup`을 검토합니다. `/orders`와 배송정보 게스트 화면은 설명만 표시하고 실제 개인 데이터는 인증이 필요합니다. `/demo`는 기존 synthetic Supabase 데이터 페이지이고 `/dev/preview`는 로컬 development 전용이므로 Vercel에서는 사용할 수 없습니다. 로컬 `.env`를 업로드하지 말고 Vercel의 Production/Preview 환경변수를 각각 확인합니다. Email provider·이메일 확인·SMTP·Google·Apple·Naver 및 허용 callback은 실제 프로젝트에서 따로 검증합니다. [입문 안내](../BEGINNER_GUIDE.md)를 참고하세요.

## Consolidation acceptance in CI (2026-11-22)

Existing `scripts/ci/make-pre-purchase-schema.mjs`, PostgreSQL migration/checksum/RLS checks remain unchanged. Vitest now discovers `.test.tsx` as well as `.test.ts`. After build, CI installs Chromium and runs `npx playwright test --config scripts/ci/consolidation.playwright.config.ts`; screenshots/traces are uploaded as `consolidation-browser-evidence`. The runner uses an isolated source snapshot and loopback port 3102, with real backend credentials disabled. It does not reuse an existing server or deploy anything. Local interactive preview: `PAYNSHIP_DEV_PREVIEW=1 npm run dev`, then `/dev/consolidation`. [Implementation limits](../../2027/LEARNING_STEP_02_PLAN_COMPILER.md).

## Main-home UI verification — 2026-11-23

The isolated Chromium config in `scripts/ci/consolidation.playwright.config.ts` now also runs `e2e/commerce-home.spec.ts`: main navigation, guest private-data boundary, product/URL destination handoff, bookmarkable catalog search, shipping guide and responsive screenshots. The original consolidated-plan tests remain. `npm start app` refreshes the isolated local source snapshot at port 3002; an existing source snapshot does not update itself when source files change. No production publication is implied by restarting that local sample app.

## Development/build output isolation — 2026-11-23

`npm run dev` uses `.next-dev`; `npm run build` and production `npm start` use `.next`. `next.config.ts` selects the directory by Next phase so a build cannot overwrite the running source dev server’s manifests. Both output directories are disposable and ignored; application data is separate. Restart an already-running source dev process after this config change. `npm start app` still serves an independent credential-free snapshot on port 3002 and now verifies `/icon.svg` status, SVG content type and body before announcing readiness. It retries the reported metadata-manifest failure instead of declaring a partially working page ready.

The reported `/_app` exception was not reproducible when inspected: both icon query variants returned 200. Another checkout runs on port 3000; this checkout’s sample app is port 3002. Do not change that other checkout to repair this one. The same-checkout dev/build concurrency verification and actual results are recorded in [Step 3](../../2027/LEARNING_STEP_03_MAIN_COMMERCE_HOME.md).

## Order-country provider — 2026-11-29

No new service subscription is required. `/purchase` is dynamically rendered per request. Vercel's country header is used by default only with server `VERCEL=1`; `PAYNSHIP_COUNTRY_PROVIDER=none` disables it. A deployment deliberately using Cloudflare may set `PAYNSHIP_COUNTRY_PROVIDER=cloudflare` only after restricting direct origin traffic and enabling trusted country-header injection. Do not merely accept client-supplied headers on an open origin. Unknown/unsupported countries produce an empty required selector at the order. Local/sample servers without a configured provider intentionally do not infer a country. No real deployment configuration was changed or verified in this task. [Provider semantics and tests](../../2027/LEARNING_STEP_05_ORDER_COUNTRY.md).

The browser config now includes `e2e/store-discovery.spec.ts` alongside commerce/consolidation tests: no browse destination controls, product-first rendering, category history, exact draft handoff, manual order country and spoofed-header fallback. Retired catalog search is no longer a shipped feature.

## Connected backend verification — 2026-12-01

The existing `verify` check name remains. CI now separates `verify`, `backend`, `browser` and an always-running `evidence` summary. The backend job runs a fresh native PostgreSQL/Auth stack with generated local credentials and restricted app role; source/test snapshots exclude real env files. `workflow_dispatch` supports manual reruns after the workflow is pushed. Reports/traces are artifacts, not a production deployment; missing evidence is not a pass. Local one-command setup/run/report and scope are in [the harness guide](../Testing/BACKEND_HARNESS.md). No real provider keys or database are needed or accepted for this harness.

## Vercel build inputs — 2026-12-13

Keep `tests/harness/` and `scripts/` together when filtering the source tree. The Playwright helpers import `scripts/harness/model.mjs`. The old `.vercelignore` left those helpers in the upload without their dependency. A clean install with the old exclusions reproduced TS2307 in both `helpers.ts` and `identity.spec.ts`.

The corrected filter omits both directories from Vercel. Local and CI checks still cover the full harness. The `verify` job also runs `npm run type-check` on a temporary Git archive filtered with `.vercelignore`, so a missing dependency can fail CI even if the full checkout builds. The archive check uses the committed files at `HEAD` and the existing installation of dependencies.

The consolidated checkout passed lint, type checking, 751 application tests (including security and policy checks), 15 harness tests, documentation checks and the full production build. A clean copy with the corrected exclusions, pinned dependencies and no local `.env` passed type checking and `npm run build` (41/41 static pages). No production release was performed.
