# BEÜN Academy Web

BEÜN Academy için bağımsız tanıtım, duyuru ve indirme bilgileri sitesi. Astro, TypeScript ve Three.js kullanır. Kurumsal logo yerel önizleme için kullanılır; kurum tarafından onaylandığı iddia edilmez. Gerçek ve onaylanmış sürüm sağlanana kadar indirmeler pasiftir.

## Yerel çalışma

Node.js 24 kullanın:

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Kalite kontrolleri: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:e2e` ve build sonrasında `npm run test:links`. Playwright tarayıcısı gerekirse `npx playwright install chromium` ile kurulur.

## Sürüm güvenliği

`src/data/downloads.ts` ve `src/data/release-rules.ts` sürüm bilgilerini yönetir. `npm run releases:inspect` yalnızca herkese açık release bilgisini inceler; indirme etkinleştirmez. Yayın için gerçek paket, doğru sürüm ve SHA-256, bağımsız imza doğrulaması ve sahip onayı gereklidir. `npm run build` etkin sürümlerin doğrulama kapılarını çalıştırır. İlgili kaynak proje veya veritabanına yazılmaz.

Netlify yapılandırması depoda yer alır; bu, sitenin yayımlandığı anlamına gelmez. Kullanıcıya ait kaynak talimatlar ve yerel QA çıktıları bu genel depoya dahil edilmez.

## Cloudflare Pages

Use the Astro preset with `npm run build`, output directory `dist`, and Node.js 24 (`.nvmrc`). `public/_headers` and `public/_redirects` supply static security headers, cache rules and legacy redirects; Astro generates `404.html`. The Netlify configuration remains available independently. Verify the deployed response headers, redirects and 404 after connecting a Cloudflare account; a local build cannot establish a live deployment.
