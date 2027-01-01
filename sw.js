/* 똑딱계산 서비스워커 — network-first
   - 온라인일 때는 항상 네트워크에서 최신 파일을 받고 캐시를 갱신합니다.
   - 오프라인일 때만 캐시에 저장된 파일로 대체합니다.
   - googleda65f69e0b57f945.html / sitemap.xml / ads.txt 는 캐싱하지 않습니다. */
const CACHE_NAME = 'ttakttak-v19';
const PRECACHE = [
  '/',
  '/index.html',
  '/about.html',
  '/privacy.html',
  '/terms.html',
  '/guide/',
  '/guide/index.html',
  '/guide/vat-filing-2027-jan.html',
  '/guide/freelancer-withholding-2027.html',
  '/guide/2027-real-estate-tax-loan.html',
  '/guide/accounting-basics-mistakes.html',
  '/guide/2027-car-tax-prepayment.html',
  '/guide/four-insurance-2027.html',
  '/guide/unemployment-benefit-2027.html',
  '/guide/min-wage-2027.html',
  '/guide/yearend-card-deduction-2026.html',
  '/manifest.webmanifest',
  '/assets/styles.css',
  '/assets/common.js',
  '/assets/mini-calc.js',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/apple-touch-icon.png',
  '/calculators/account-journal.html',
  '/calculators/expense-evidence.html',
  '/calculators/depreciation-check.html',
  '/calculators/delivery-margin.html',
  '/calculators/seller-profit.html',
  '/calculators/vat-simplified.html',
  '/calculators/card-fee.html',
  '/calculators/break-even.html',
  '/calculators/min-wage-2027.html',
  '/calculators/weekly-holiday-pay.html',
  '/calculators/freelancer-tax.html',
  '/calculators/four-insurance.html',
  '/calculators/severance-pay.html',
  '/calculators/yearend-card-deduction.html',
  '/calculators/unemployment-benefit.html',
  '/calculators/annual-leave-allowance.html',
  '/calculators/overtime-allowance.html',
  '/calculators/prorated-salary.html',
  '/calculators/parttime-labor-cost.html',
  '/calculators/vat-general.html',
  '/calculators/rent-pyeong-convert.html',
  '/calculators/savings-interest.html',
  '/calculators/loan-repayment.html',
  '/calculators/compound-growth.html',
  '/calculators/insurance-guide.html',
  '/calculators/withholding-tax.html',
  '/calculators/tax-penalty.html',
  '/calculators/corp-vs-sole.html',
  '/calculators/financial-ratios.html',
  '/calculators/confusing-accounts.html',
  '/calculators/brokerage-fee.html',
  '/calculators/acquisition-tax.html',
  '/calculators/gift-transfer-tax.html',
  '/calculators/car-tax-fuel.html',
  '/calculators/business-day-dday.html',
  '/calculators/unit-percent.html',
  '/calculators/lotto-generator.html',
  '/calculators/dutch-pay.html'
];
const NEVER_CACHE = [
  '/googleda65f69e0b57f945.html',
  '/sitemap.xml',
  '/ads.txt'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.indexOf(url.pathname) !== -1) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match('/index.html'))
      )
  );
});
