# 똑딱계산 — 배포·검색등록·애드센스 체크리스트

이 폴더(`calc-hub/`)는 순수 정적 HTML/CSS/JS 사이트입니다. 서버·데이터베이스·빌드 과정이 필요 없으며,
Cloudflare Pages, GitHub Pages, Netlify, Vercel 등 어떤 정적 호스팅에든 폴더째 올리면 바로 동작합니다.

---

## 0. 도메인·연락처 (설정 완료)

- 기준 URL은 **`https://calcddok.com`** 으로 모든 파일에 반영되어 있습니다.
  - `index.html`, `about.html`, `privacy.html`, `terms.html`
  - `calculators/*.html` (10개) — `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD의 `url`/`item`
  - `sitemap.xml` (모든 `<loc>`)
  - `robots.txt` (`Sitemap:` 줄)
- 저장소 루트의 `CNAME` 파일 내용은 `calcddok.com` 입니다. (GitHub Pages **Custom domain** 과 같은 값)
- 연락처 이메일은 `dbtjd3590@naver.com` 으로 설정되어 있습니다. (`about.html`, `privacy.html`, `terms.html`) 다른 이메일로 바꾸려면 세 파일에서 찾아 바꾸세요.
- 나중에 도메인을 바꾸려면 사이트 폴더에서:
   ```bash
   grep -rl "https://calcddok.com" . | xargs sed -i 's#https://calcddok.com#https://새도메인.com#g'
   echo "새도메인.com" > CNAME
   ```
   ※ `DEPLOY-GUIDE.md` 자체는 바꾸지 않아도 됩니다(배포에서 빼도 됨).

---

## 1. 5분 배포

### 방법 A — Cloudflare Pages (대안)
1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Upload assets**
2. 프로젝트 이름 입력(예: `ttokttak-calc`) → `calc-hub` 폴더 **전체를 드래그앤드롭** → Deploy
3. `https://ttokttak-calc.pages.dev` 주소가 바로 발급됩니다.
4. 커스텀 도메인: 프로젝트 → **Custom domains** → 도메인 추가 → Cloudflare DNS 안내대로 레코드 설정(무료 SSL 자동).
5. 이후 수정 시 같은 화면에서 새 파일을 다시 업로드하거나, Git 저장소를 연결해 자동 배포할 수 있습니다.

### 방법 B — GitHub Pages (현재 적용 중)
- 저장소: `dbtjd3766-del/ca1c-hub` (Public) — https://github.com/dbtjd3766-del/ca1c-hub
- 브랜치: `main`(원본) · `gh-pages`(배포) — 두 브랜치 모두 루트에 사이트 파일과 `CNAME`이 있습니다.
- 저장소 → **Settings → Pages**
  - Source: `Deploy from a branch` → Branch: `gh-pages` / `/ (root)`
  - Custom domain: `calcddok.com` (`CNAME` 파일과 같은 값)
  - **Enforce HTTPS**: 도메인 인증이 끝나면 켜기
- Cloudflare DNS 레코드 (도메인 등록: Cloudflare Registrar, 네임서버 `dawn.ns.cloudflare.com` / `jason.ns.cloudflare.com`)

  | Type | Name | Content | Proxy status |
  | --- | --- | --- | --- |
  | A | `@` | `185.199.108.153` | DNS only (회색) |
  | A | `@` | `185.199.109.153` | DNS only (회색) |
  | A | `@` | `185.199.110.153` | DNS only (회색) |
  | A | `@` | `185.199.111.153` | DNS only (회색) |
  | CNAME | `www` | `dbtjd3766-del.github.io` | DNS only (회색) |

  - **Cloudflare 프록시(주황 구름)는 끄고 DNS only(회색)** 로 두세요. 프록시를 켜면 GitHub Pages가 SSL 인증서(Let's Encrypt)를 자동 발급할 때 검증에 실패할 수 있습니다.
  - `www`를 안 쓰더라도 `www.calcddok.com` → `calcddok.com` 연결을 위해 CNAME 레코드는 넣어 두는 것이 좋습니다.
- 레코드를 넣고 몇 분~1시간 안에 GitHub Pages Settings에 “DNS check successful”가 뜨면 **Enforce HTTPS**를 켭니다.
- 이후 수정 시: `main`과 `gh-pages`에 commit & push → 몇 분 안에 자동 배포.

### 업로드 전 체크
- 폴더 구조 유지: `index.html`, `calculators/…`, `assets/styles.css`, `assets/common.js`, `assets/og-cover.png`
- `DEPLOY-GUIDE.md` 는 업로드해도 무해하지만, 빼도 됩니다.
- 사이트는 외부 CDN·폰트·스크립트를 불러오지 않습니다(완전 자립형, 개인정보 보호 배지와 일치).

---

## 2. Google Search Console 등록

1. [search.google.com/search-console](https://search.google.com/search-console) → **속성 추가**
2. **도메인** 방식 권장(Cloudflare DNS면 TXT 레코드 한 줄로 인증, 모든 하위 경로 포함).
   - 도메인 인증이 어려우면 **URL 접두어** 방식으로 `https://calcddok.com/` 등록 후, `index.html`의 `<head>`에 소유확인 `<meta name="google-site-verification" content="...">` 를 추가.
3. 인증 후 **Sitemaps** → `https://calcddok.com/sitemap.xml` 제출.
4. **URL 검사(상단 검색창)** 에서 `index.html`과 대표 계산기 2~3개 URL을 넣고 **색인 요청**.
5. 1~3일 뒤 **색인 생성 → 페이지** 에서 14개 URL이 잡히는지 확인합니다.

---

## 3. 네이버 서치어드바이저 등록

1. [searchadvisor.naver.com](https://searchadvisor.naver.com) → **웹마스터 도구 → 사이트 등록** → `https://calcddok.com/`
2. **소유확인**: 방법 중 하나 선택
   - HTML 파일 업로드: 안내받은 `naver*.html` 파일을 사이트 루트(`calc-hub/` 루트)에 올리기
   - 또는 HTML 태그: `index.html`의 `<head>` 안에 `<meta name="naver-site-verification" content="...">` 추가
3. **요청 → 사이트맵 제출** → `https://calcddok.com/sitemap.xml`
4. **요청 → 웹페이지 수집** 에서 대표 URL(홈, 배달앱 마진, 2027 최저시급, 4대보험, 퇴직금)을 수동 수집 요청.
5. **검색 노출 → 사이트 최적화** 에서 페이지 제목·설명이 잘 읽히는지 확인.

---

## 4. Google AdSense 체크리스트

승인 전 확인 사항 (구글 정책·심사 기준은 수시로 바뀌므로 AdSense 고객센터 최신 안내도 함께 확인):

- [ ] **도메인 소유권·연락처**: `about.html` / `privacy.html` / `terms.html` 에 운영 목적, 개인정보처리방침, 약관, 연락처가 있음 (이미 작성됨 — 이메일만 교체)
- [ ] **고유 콘텐츠**: 계산기마다 설명·계산 예시·기준표·FAQ가 본문으로 충분히 작성되어 있음
- [ ] **검색 유입 확인**: Search Console·네이버에 sitemap 제출 후 최소 며칠 지나 등록 확인
- [ ] **AdSense 가입**: 사이트 URL 입력 → `ads.txt` 안내에 따라 루트의 `ads.txt` 주석을 해제하고 본인 `pub-…` ID 입력
  ```
  google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
  ```
- [ ] **광고 코드 삽입 위치**: 각 페이지에 준비된 `.ad-slot` 두 곳(① 결과 아래, ② 설명 아래)의 주석 안에 AdSense 광고 단위 코드를 넣습니다.
  - 절대 입력칸·결과 숫자 **위/사이**에 넣지 마세요.
  - `auto ads`를 쓸 경우에도 입력 폼 위에는 배치하지 않도록 고정 위치/제외 설정을 확인하세요.
  - 광고 단위 스크립트는 공통으로 한 번(`</head>` 또는 `</body>` 직전) 넣고, 각 슬롯에는 `<ins class="adsbygoogle" ...>` 만 두는 방식이 관리가 쉽습니다.
  - 예: `<div class="ad-slot" style="min-height:0;border:0;background:none;padding:0"> <ins class="adsbygoogle" ...></ins> <script>(adsbygoogle=window.adsbygoogle||[]).push({});</script> </div>`
- [ ] **정책 금지 콘텐츠 없음**: 도박·성인·불법 의약품 등 없음. 계산 결과는 '참고용 추정치'로 명시되어 있음
- [ ] **트래픽·유입 경로**: SNS 스팸, 클릭 유도("광고 눌러주세요") 금지
- [ ] 심사는 보통 며칠~2주. 승인 후 ads.txt 상태가 '승인됨'인지 AdSense → 사이트 → ads.txt 에서 확인.

---

## 5. 요율이 바뀌면 이곳을 고치세요

| 계산기 | 바뀌는 것 | 수정 위치 |
| --- | --- | --- |
| 2027 최저시급 | 최저시급(매년 8월 초 고시) | `calculators/min-wage-2027.html` 의 `WAGE`, 표·문구 |
| 주휴수당 | 시급 기본값 | `calculators/weekly-holiday-pay.html` 기본값 |
| 4대보험 | 국민연금·건강·장기요양·고용·산재 요율 | `calculators/four-insurance.html` 의 `RATES` 및 표 |
| 간이과세 | 업종별 부가가치율·공제율·면제 기준 | `calculators/vat-simplified.html` 의 `<select>` options·표 |
| 카드수수료 | 반기 우대수수료율(2월·8월) | `calculators/card-fee.html` 의 `TIERS`·표 |
| 배달앱 | 중개이용료·배달비 프리셋 | `calculators/delivery-margin.html` 의 `<option value="요율|배달비|결제%">` |
| 스마트스토어·쿠팡 | 수수료 프리셋 | `calculators/seller-profit.html` 의 `<option value="…">` |
| 프리랜서·퇴직금 | 세율·법 기준 변경 시 | 각 페이지의 계산식·표 |
| 기준일 표시 | 모든 페이지 | 각 HTML 상단 배지 및 복사 문구의 `2026-12-22` |

---

## 6. 로컬 확인 방법 (선택)

```bash
# 사이트 폴더에서 정적 서버 실행
cd calc-hub
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 열기
```

- 모든 계산은 `assets/common.js` + 각 페이지 하단 스크립트로 동작합니다.
- 문의·수정 요청이 있으면 해당 페이지의 기준표와 함께 전달해 주세요.
