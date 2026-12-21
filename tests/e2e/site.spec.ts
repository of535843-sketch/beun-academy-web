import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DOWNLOAD_LIST } from '../../src/data/downloads';
import { isDownloadActive } from '../../src/utils/validate-download';

const routes = [
  '/',
  '/ozellikler/',
  '/indir/',
  '/duyurular/',
  '/hakkinda/',
  '/sss/',
  '/destek/',
  '/gizlilik/',
  '/kullanim/',
];
for (const width of [
  320, 360, 375, 390, 393, 412, 414, 430, 480, 600, 768, 820, 840, 1024, 1280, 1366, 1440, 1536,
  1920, 2560,
]) {
  test(`responsive pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        route,
      ).toBeLessThanOrEqual(1);
      const clipped = await page
        .locator('main h1, main h2, main a, main button')
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => {
              const rect = node.getBoundingClientRect();
              const style = getComputedStyle(node);
              return (
                rect.width > 0 &&
                rect.height > 0 &&
                style.visibility !== 'hidden' &&
                (rect.left < -1 || rect.right > innerWidth + 1)
              );
            })
            .map((node) => node.textContent?.trim().slice(0, 80)),
        );
      expect(clipped, `${route} protruding content`).toEqual([]);
    }
  });
}
for (const route of routes) {
  test(`accessibility ${route}`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
test('download buttons match release status', async ({ page }) => {
  await page.goto('/indir/');
  await expect(page.getByRole('button', { name: 'İndirme kullanılamıyor' })).toHaveCount(
    DOWNLOAD_LIST.filter((item) => !isDownloadActive(item)).length,
  );
});
test('mobile menu and FAQ work by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: /menü/i });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await page.goto('/sss/');
  const summary = page.locator('summary').first();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(summary.locator('..')).toHaveAttribute('open', '');
});
test('drafts and unapproved legal pages are not indexed', async ({ page }) => {
  await page.goto('/duyurular/');
  await expect(page.locator('a[href*="web-sitesi-yayinda"]')).toHaveCount(0);
  for (const route of ['/gizlilik/', '/kullanim/', '/404.html']) {
    await page.goto(route);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  }
});

test('navigation, reflow and client errors', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  await page.setViewportSize({ width: 640, height: 900 });
  await page.goto('/');
  await page.evaluate(() => {
    document.body.style.zoom = '2';
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
  await page.evaluate(() => {
    document.body.style.zoom = '';
  });
  await page.goto('/indir/');
  await page.getByRole('link', { name: 'BEÜN Academy ana sayfa' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(failures).toEqual([]);
});
test('unknown URL returns 404', async ({ request }) => {
  const response = await request.get('/nonexistent-qa-route/');
  expect(response.status()).toBe(404);
});

test('reduced motion keeps static stage usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.stage-fallback')).toBeVisible();
  await expect(page.locator('[data-stage-canvas] canvas')).toHaveCount(0);
});
test('WebGL unavailable retains fallback and navigation', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith('webgl')) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('.stage-fallback')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-stage-canvas] canvas')).toHaveCount(0);
});

test('3D scene renders and context loss restores fallback', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const stage = page.locator('[data-product-stage]');
  await expect(stage).toHaveClass(/scene-ready/, { timeout: 15000 });
  const canvas = page.locator('[data-stage-canvas] canvas');
  await expect(canvas).toBeVisible();
  const image = await canvas.screenshot();
  const distinct = await page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const sample = document.createElement('canvas');
    sample.width = 32;
    sample.height = 32;
    const ctx = sample.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 32, 32);
    const data = ctx.getImageData(0, 0, 32, 32).data;
    const colors = new Set<string>();
    for (let i = 0; i < data.length; i += 4) colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
    return colors.size;
  }, image.toString('base64'));
  expect(distinct).toBeGreaterThan(5);
  const canLose = await canvas.evaluate((node: HTMLCanvasElement) => {
    const gl = node.getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (!ext) return false;
    ext.loseContext();
    return true;
  });
  if (canLose) {
    await expect(stage).not.toHaveClass(/scene-ready/);
    await expect(page.locator('.stage-fallback')).toBeVisible();
  }
});

test('throttled network and CPU preserve core content', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chrome DevTools throttling only');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 200,
    downloadThroughput: 500_000 / 8,
    uploadThroughput: 500_000 / 8,
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.stage-fallback')).toBeVisible();
});

test('fallback modes do not load the Three.js scene chunk', async ({ browser }) => {
  for (const mode of ['reduced', 'no-webgl', 'data-saver']) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    });
    if (mode === 'data-saver')
      await context.addInitScript(() =>
        Object.defineProperty(navigator, 'connection', {
          value: { saveData: true },
          configurable: true,
        }),
      );
    if (mode === 'no-webgl')
      await context.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement,
          ...args: Parameters<typeof original>
        ) {
          if (String(args[0]).startsWith('webgl')) return null;
          return original.apply(this, args);
        } as typeof original;
      });
    const page = await context.newPage();
    const sceneRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('hero-scene.')) sceneRequests.push(request.url());
    });
    await page.goto('/');
    await expect(page.locator('.stage-fallback')).toBeVisible();
    await page.waitForTimeout(1200);
    expect(sceneRequests, mode).toEqual([]);
    await context.close();
  }
});

test('offscreen scene does not render on pointer movement', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawElements;
    (window as unknown as Window & { drawCount: number }).drawCount = 0;
    proto.drawElements = function (...args: Parameters<typeof draw>) {
      (window as unknown as Window & { drawCount: number }).drawCount++;
      return draw.apply(this, args);
    };
  });
  await page.goto('/');
  await expect(page.locator('[data-product-stage]')).toHaveClass(/scene-ready/);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const before = await page.evaluate(
    () => (window as unknown as Window & { drawCount: number }).drawCount,
  );
  await page
    .locator('[data-product-stage]')
    .dispatchEvent('pointermove', { clientX: 200, clientY: 200 });
  await page.waitForTimeout(500);
  const after = await page.evaluate(
    () => (window as unknown as Window & { drawCount: number }).drawCount,
  );
  expect(before).toBeGreaterThan(0);
  expect(after).toBe(before);
});
test('touch portrait and landscape keep navigation usable', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
  await context.close();
});

test('mobile navigation is reachable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Özellikler/i }).first()).toBeVisible();
  await context.close();
});

test('mobile user can opt into the 3D scene', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const sceneRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('hero-scene.')) sceneRequests.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('.stage-fallback')).toBeVisible();
  expect(sceneRequests).toEqual([]);
  const toggle = page.getByRole('button', { name: /3D görünümü aç/i });
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await expect(page.locator('[data-product-stage]')).toHaveClass(/scene-ready/, { timeout: 15000 });
  expect(sceneRequests.length).toBeGreaterThan(0);
  await context.close();
});

test('university logo asset loads from local origin', async ({ page }) => {
  await page.goto('/');
  const logo = page.locator('img[src="/images/brand/beun-official-logo.svg"]').first();
  await expect(logo).toBeVisible();
  expect(
    await logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
  ).toBe(true);
});
