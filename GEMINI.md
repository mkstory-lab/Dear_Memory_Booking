# Dear Memory Booking — 프로젝트 & 배포 운영 지침 (GEMINI.md)

이 문서는 `Dear_Memory_Booking` 워크스페이스에서 에이전트가 새 대화 시작 즉시 **프로젝트 구조, GitHub, Vercel, Google Apps Script(GAS), 로컬 환경(.env.local), 도메인 불변 규칙**을 파악해 분석·수정·검증·배포할 수 있도록 정리한 기준 지침입니다.

---

## 1. 프로젝트 개요 및 기술 스택

- **서비스**: 디어메모리(DEAR MEMORY) 본식스냅 예약·계약 자동화, 통합 관리자 CRM, 짝꿍 추천 원장, 작가 스케줄 포털
- **프레임워크**: Next.js 15 (`App Router`, `^15.1.12`), React 19, TypeScript 5, Tailwind CSS 3
- **문서 생성**: `jsPDF` + `html2canvas` (클라이언트 A4 2페이지 PDF 및 JPG 생성)
- **백엔드/저장소**: Google Apps Script Web App (`GmailApp`, `DriveApp`, `SpreadsheetApp`, `CalendarApp`) + Vercel Serverless Functions

---

## 2. 외부 서비스 연결 및 CLI 확인 절차

작업이나 배포 요청을 받으면 아래 순서로 현재 로컬 연결 상태를 먼저 확인합니다.

### A. GitHub
- **원격 저장소**: `origin` -> `https://github.com/mkstory-lab/Dear_Memory_Booking.git`
- **기본 브랜치**: `main`
- **인증 참고**:
  - 로컬 Git은 Windows Git Credential Manager(`credential.helper=manager`)를 통해 동작합니다.
  - `gh` CLI가 미로그인 상태일 수 있으므로, 원격 확인·푸시는 `git ls-remote origin HEAD` / `git push` 등 표준 `git` 명령을 우선 사용합니다.

### B. Vercel
- **운영 도메인**: `https://dear-memory-booking.vercel.app`
- **리전 설정 (`vercel.json`)**:
  - `src/app/api/staff/schedule/route.ts` -> `icn1` (서울)
  - `src/app/api/staff/session/route.ts` -> `icn1` (서울)
- **연결 확인 절차**:
  1. `vercel whoami` 및 `vercel project ls` 실행 (운영 계정: `mkstory-lab`, 프로젝트: `dear-memory-booking`)
  2. 프로젝트 루트에 `.vercel/project.json`이 없으면 아래 명령으로 연결합니다:
     ```powershell
     vercel link --project dear-memory-booking
     ```
  3. 환경변수 동기화 시 주의: 일반 Config 변수(`ADMIN_LEGACY_WEDDINGS_2026`, `NEXT_PUBLIC_DEAR_MEMORY_*`, `REFERRALS_ENABLED`, `REFERRAL_GAS_WEBAPP_URL`)는 `vercel env pull .env.local --environment=production`으로 내려받지만, Vercel에 `Secret`으로 저장된 변수(`REFERRAL_JOURNAL_SECRET`, `REFERRAL_SESSION_SECRET`, `REFERRAL_ADMIN_PASSWORD_HASH`, `APP_SECRET` 등)는 `"[SENSITIVE]"`로 대체되므로 기존 로컬 비밀키가 덮어써지지 않도록 주의합니다.
  4. 운영 배포 전에는 반드시 사전 검증(타입체크, 테스트, 프로덕션 빌드)을 통과해야 합니다.

### C. Google Apps Script (`clasp`)
- **설정 파일**:
  - `google-apps-script/.clasp.json`: `scriptId` = `1h-akioERbSbwu-n44qCA2Asomx8KB8iYilxZ2IyS96hGuxWCFctMiD6K`, `rootDir` = `google-apps-script`
  - `google-apps-script/appsscript.json`: `timeZone: "Asia/Seoul"`, `runtimeVersion: "V8"`, `webapp: { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" }`
- **현재 운영 배포**:
  - Deployment ID: `AKfycby6kW5BWQm4cZrdrjXQWGRPw9vvZgAziw0EyMt_1T9BFXIQrXs0FxhbBVrVRZ5rb_r8BA` (`@16 - Safe revision recovery and retry`)
  - Web App URL: `https://script.google.com/macros/s/AKfycby6kW5BWQm4cZrdrjXQWGRPw9vvZgAziw0EyMt_1T9BFXIQrXs0FxhbBVrVRZ5rb_r8BA/exec`
- **명령어**:
  - 상태/배포 목록 확인: `clasp -P google-apps-script/.clasp.json deployments`
  - 코드 반영: `clasp -P google-apps-script/.clasp.json push`
  - **중요**: Web App URL(`/exec`)이 변경되지 않도록 새 배포를 추가하지 말고 기존 Deployment ID를 지정해 업데이트합니다:
    ```powershell
    clasp -P google-apps-script/.clasp.json deploy -i AKfycby6kW5BWQm4cZrdrjXQWGRPw9vvZgAziw0EyMt_1T9BFXIQrXs0FxhbBVrVRZ5rb_r8BA -d "변경 요약"
    ```
- **절대 주의**: Apps Script `PropertiesService`의 `DM_REFERRAL_SECRET`, `DM_REFERRAL_SHEET_ID`, `DM_REFERRAL_ADMIN_EMAIL` 및 `ReferralJournal` 시트 스키마(`transaction_id`, `events_json`)를 임의로 초기화하거나 변경하지 마세요.

---

## 3. 프로젝트 구조 (Quick Map)

### 프론트엔드 페이지 (`src/app/`)
- **고객 계약**:
  - `/` (`src/app/page.tsx`), `/apply` (`src/app/apply/page.tsx`): 상품 안내 및 계약 Step Form
  - `/review` (`src/app/review/page.tsx`, `src/components/review/RepresentativeReviewView.tsx`): 대표 승인 검토, 수정, PDF/JPG 생성 및 최종 발송
- **통합 관리자 (`/admin/*`)** (`src/components/admin/AdminShell.tsx`, `useAdminCrm.tsx`):
  - `/admin`: 대시보드 (`DashboardPage.tsx`)
  - `/admin/contracts`: 계약서 관리 (`ContractsPage.tsx`)
  - `/admin/customers`, `/admin/customers/[id]`: 고객 관리 (`CustomersPage.tsx`, `CustomerDetailPage.tsx`)
  - `/admin/customers/[id]/revision`: 계약 개정 및 재발송 (`src/app/admin/customers/[id]/revision/page.tsx`)
  - `/admin/calendar`, `/admin/new-calendar`: 캘린더 및 통합 예식 일정 (`CalendarPage.tsx`, `UnifiedWeddingCalendar.tsx`)
  - `/admin/payments`: 매출/입금 관리 (`PaymentsPage.tsx`)
  - `/admin/delivery`: 납품 관리 (`DeliveryPage.tsx`)
  - `/admin/staff`: 작가·스케줄 관리 (`StaffAdminPage.tsx`)
  - `/admin/buddy`: 짝꿍코드 관리 (`src/components/buddy/BuddyAdmin.tsx`)
  - `/admin/referrals`: 기존 추천 관리 (`src/components/referrals/ReferralAdmin.tsx`)
- **작가 포털**:
  - `/staff` (`src/app/staff/page.tsx`, `StaffClient.tsx`): 작가 로그인 및 배정 스케줄 조회

### API 라우트 (`src/app/api/`)
- **계약 플로우**:
  - `POST /api/submit-contract`: 고객 계약 접수, 원장 기록, `after()`로 대표 알림 메일 비동기 발송
  - `GET /api/review-contract`: 토큰 복호화 및 검토 데이터 조회(토큰 없을 시 샘플 미리보기)
  - `POST /api/approve-and-send`: 최종 승인 및 PDF/JPG 고객·대표 메일 발송, Drive/Calendar 연동
  - `POST /api/validate-partner-code`, `POST /api/referrals/validate`: 짝꿍 코드 검증
  - `GET /api/demo/mailbox`: Mock 모드 가상 메일함
- **관리자 / 원장 / 작가**:
  - `GET/POST/DELETE /api/referrals/admin/session`: 관리자 세션 인증
  - `GET/POST /api/referrals/admin/crm`: 통합 CRM 조회·명령 처리
  - `GET/POST /api/referrals/admin/contract-revision`: 계약 개정 조회·발송
  - `POST /api/referrals/admin/import`: 기존 계약 가져오기
  - `GET /api/referrals/admin/legacy-weddings`: `ADMIN_LEGACY_WEDDINGS_2026` 조회
  - `GET/POST /api/referrals/admin/staff`: 작가 계정/배정/수동 일정 관리
  - `GET/POST /api/referrals/buddy`: 짝꿍코드 원장 관리
  - `GET/POST/DELETE /api/staff/session`, `GET /api/staff/schedule`: 작가 로그인 및 배정 일정 조회 (서울 `icn1`)

### 핵심 설정·도메인 로직 (`src/config/`, `src/lib/`, `src/services/`)
- `src/config/products.ts`, `options.ts`, `discounts.ts`, `paymentAccount.ts`, `contractPolicy.ts`
- `src/lib/pricing.ts`, `token.ts` (AES-256-CBC + HMAC-SHA256 승인 토큰), `pdfGenerator.ts`, `emailTemplates.ts`, `idempotency.ts`, `contractNumber.ts`
- `src/components/pdf/ContractDocument.tsx`: A4 2페이지(계약서 + 약관) PDF/이미지 렌더링 컴포넌트
- `src/services/googleAppsScriptAdapter.ts`, `mockBackendAdapter.ts`, `backendAdapter.ts`
- `src/lib/referrals/*`: `ledger.ts`, `gasStore.ts`(CAS + HMAC), `server.ts`, `adminAuth.ts`, `contractIntegration.ts`, `input.ts`, `issuance.ts`, `importContract.ts`
- `src/lib/buddy/ledger.ts`, `src/lib/admin/*` (`crm.ts`, `staff.ts`, `staffAuth.ts`, `contractRevision.ts`, `delivery.ts`, `bookingStats.ts`, `recoverMetadata.ts`, `legacyBookingDates.ts`, `unifiedWeddingCalendar.ts`)

### Google Apps Script (`google-apps-script/`)
- `Code.gs`: `doPost` 라우팅(`referral_journal`, `submit_contract`, `revise_contract`, `approve_and_send`, `validate_partner_code`), `doGet`, 메일·Drive·Excel(.xlsx XML)·Calendar 처리
- `ReferralJournal.gs`: `dmReferralJournal_` (HMAC 검증, LockService, `limit` 속도제한, `read`/`append` CAS 트랜잭션)
- `ReferralSetup.gs`: `dmReferralSetupPage_`, `dmReferralSetup`, `dmInitializeReferrals_` (소유자 전용)

---

## 4. 환경 변수 (`.env.local`) 관리 규칙

`.env.local`은 `.gitignore`에 의해 Git 추적에서 제외됩니다. **비밀키, 비밀번호 해시, 원장 사본은 절대 코드·문서·Git·로그에 커밋하거나 출력하지 마세요.**

| 변수명 | 용도 및 주의사항 |
|---|---|
| `NEXT_PUBLIC_APP_URL` | 리뷰 링크 생성 기준 URL (로컬 `http://localhost:3000`, 운영 `https://dear-memory-booking.vercel.app`) |
| `APP_SECRET` | 계약 승인 토큰 AES-256-CBC / HMAC-SHA256 암호화 키 (운영 토큰 복호화 시 운영 값과 일치 필요) |
| `GAS_WEBAPP_URL` | 계약/메일/Drive용 GAS Web App URL (미설정 시 `googleAppsScriptAdapter.ts`에 기본 운영 URL fallback이 존재하므로 로컬 테스트 시 주의) |
| `DEAR_MEMORY_REP_EMAIL`, `DEAR_MEMORY_REP_PHONE` | 대표 수신 메일 및 연락처 |
| `NEXT_PUBLIC_DEAR_MEMORY_BANK_NAME`, `NEXT_PUBLIC_DEAR_MEMORY_ACCOUNT_NUMBER`, `NEXT_PUBLIC_DEAR_MEMORY_ACCOUNT_HOLDER` | **3개 모두 설정**될 때만 PDF 계약서에 입금 계좌 표시 (누락 시 별도 확인 안내 표시) |
| `REFERRALS_ENABLED` | `'true'`여야 추천/CRM/작가 API 활성화 (`src/lib/referrals/server.ts`) |
| `REFERRAL_GAS_WEBAPP_URL` | 추천 원장 GAS URL (미설정 시 `GAS_WEBAPP_URL` 사용) |
| `REFERRAL_JOURNAL_SECRET` | GAS Script Property `DM_REFERRAL_SECRET`과 일치해야 하는 32자 이상 HMAC 비밀키 |
| `REFERRAL_SESSION_SECRET` | 관리자/작가 세션 쿠키 서명용 32자 이상 비밀키 |
| `REFERRAL_ADMIN_PASSWORD_HASH` | `salt:scryptHex` 형식 관리자 비밀번호 해시 |
| `ADMIN_LEGACY_WEDDINGS_2026` | 134건 기존 계약 일정 JSON 배열 (`src/app/api/referrals/admin/legacy-weddings/route.ts`) |

---

## 5. 빌드·테스트·도메인 불변 규칙

### 검증 명령 (Windows PowerShell 기준 `npm.cmd` 사용 가능)
`next.config.ts`에 `eslint.ignoreDuringBuilds: true`와 `typescript.ignoreBuildErrors: true`가 설정되어 있으므로 **빌드만으로는 타입 오류가 잡히지 않습니다.** 코드 수정 후 반드시 아래 순서로 검증하세요.

```powershell
npx tsc --noEmit
npm run test:pdf-config
npm run test:acceptance
npm run test:referrals
npm run test:buddy
npm run test:admin
npm run build
```
(필요 시 `scripts/run-contract-revision-tests.ts`, `scripts/run-unified-wedding-calendar-tests.ts`도 `npx tsx`로 추가 실행)

### 핵심 도메인 불변 규칙 (수정 시 절대 훼손 금지)
1. **상품 스펙**:
   - 실속형(`standard`): `1,250,000원`, 부부앨범 15x12 70p 1권, 보정 70장, 원본 2,000장 이상
   - 화보형(`album_plus`): `1,450,000원`, 부부앨범 15x12 80p 1권 + 부모님앨범 12x8 40p 2권, 보정 80장, 원본 3,000장 이상
   - 앨범 페이지 수(70p/80p)와 사진 보정 장수는 별개이며 혼동하지 않습니다.
2. **PDF 계약서 레이아웃**:
   - 계약서 본문 A4 1페이지 + 약관 A4 1페이지 = **총 2페이지** 유지. 화보형 앨범 사양은 `ContractDocument.tsx`에서 줄바꿈을 `/`로 치환해 1줄 표기하며 원본 상품 설정은 수정하지 않습니다.
3. **짝꿍 할인 정책**:
   - 고객 입력 시 자유 입력만으로도 즉시 5만원 차감되며, 등록된 활성 코드(`DM-XXXXXXXX`)와 정확히 일치할 때만 추천 관계를 연결합니다.
4. **중복 발송 방지 & 장애 안전성**:
   - 이미 발송 완료된 계약 재요청 시 저장된 결과를 반환하며, 고객 메일 발송 성공 후 원장 저장이 실패해도 고객에게 메일을 재전송하지 않습니다.
5. **기존 이관 데이터 보존**:
   - `src/lib/admin/legacyBookingDates.ts`의 기존 계약 최초 계약일 매핑 및 취소 고객 활성 복원 차단 정책을 유지합니다.
6. **배포 안전 원칙**:
   - 실제 운영 반영(`git push`, `vercel --prod`, `clasp deploy`) 및 운영 원장/시트 쓰기 테스트는 사용자의 명확한 요청이 있을 때만 수행합니다.
