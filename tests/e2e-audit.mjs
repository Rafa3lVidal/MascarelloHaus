import { chromium } from 'playwright';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';

const PUBLIC_ROUTES = [
  '/',
  '/quem-somos/',
  '/areas-de-atuacao/',
  '/direito-civil-e-empresarial/',
  '/protecao-de-dados-lgpd/',
  '/artigos-e-publicacoes/',
  '/advocacia-3-0/',
  '/contato/',
  '/central-de-protecao-de-dados/',
  '/canal-de-denuncias/',
  '/questionario-de-conformidade/',
  '/codigo-de-conduta/',
];

const VIEWPORTS = [320, 360, 390, 412, 768, 1024, 1440];

async function launchBrowser() {
  for (const opts of [{ headless: true }, { headless: true, channel: 'chrome' }, { headless: true, channel: 'msedge' }]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next channel
    }
  }
  throw new Error('No Chromium/Chrome/Edge browser available for Playwright');
}

async function run() {
  const browser = await launchBrowser();
  const failures = [];
  const summary = {
    routesChecked: 0,
    viewportsChecked: 0,
    lgpdPassed: false,
    adminProtected: false,
    notFoundPassed: false,
    xssBlocked: false,
    mapsGated: false,
  };

  try {
    // 1. SEO, Console Errors, Asset Integrity & Single H1 on all public routes (Desktop 1440)
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const pageErrors = [];
    const failedLocalRequests = [];
    page.on('pageerror', (err) => pageErrors.push(`${page.url()}: ${err.message}`));
    page.on('response', (res) => {
      const url = res.url();
      if (url.startsWith(BASE_URL) && res.status() >= 400 && !url.includes('inexistente')) {
        failedLocalRequests.push(`${res.status()} ${url}`);
      }
    });

    for (const route of PUBLIC_ROUTES) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      summary.routesChecked++;

      const meta = await page.evaluate(() => {
        const title = document.title;
        const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
        const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
        const h1Count = document.querySelectorAll('h1').length;
        const ldJsonText = document.querySelector('script#mh-schema-jsonld')?.textContent || '';
        let ldJsonValid = false;
        try {
          const parsed = JSON.parse(ldJsonText);
          ldJsonValid = Array.isArray(parsed) && parsed.length >= 2;
        } catch {
          ldJsonValid = false;
        }
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
        return { title, desc, canonical, h1Count, ldJsonValid, overflow };
      });

      if (!meta.title || meta.title.length < 10) failures.push(`[SEO] Missing/short title on ${route}`);
      if (!meta.desc || meta.desc.length < 30) failures.push(`[SEO] Missing/short description on ${route}`);
      if (!meta.canonical.startsWith('https://mascarellohaus.adv.br/')) {
        failures.push(`[SEO] Invalid canonical on ${route}: ${meta.canonical}`);
      }
      if (meta.h1Count !== 1) failures.push(`[A11Y/SEO] Expected 1 H1 on ${route}, found ${meta.h1Count}`);
      if (!meta.ldJsonValid) failures.push(`[SEO] Invalid JSON-LD on ${route}`);
      if (meta.overflow) failures.push(`[LAYOUT] Horizontal overflow at 1440px on ${route}`);
    }

    // 2. LGPD Cookie Banner & Consent Gating Test (Fresh context)
    const lgpdContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const lgpdPage = await lgpdContext.newPage();
    await lgpdPage.goto(`${BASE_URL}/contato/`, { waitUntil: 'networkidle' });
    await lgpdPage.waitForTimeout(300);

    // Google Maps iframe MUST NOT be rendered before consent
    const mapsBefore = await lgpdPage.locator('iframe[src*="maps.google.com"]').count();
    if (mapsBefore === 0) {
      summary.mapsGated = true;
    } else {
      failures.push('[LGPD] Google Maps iframe loaded before functional consent on /contato/');
    }

    // Cookie banner must be visible with "Apenas Essenciais" button
    const rejectBtn = lgpdPage.getByRole('button', { name: /Apenas Essenciais/i });
    if ((await rejectBtn.count()) > 0) {
      await rejectBtn.first().click();
      await lgpdPage.waitForTimeout(300);
      const prefs = await lgpdPage.evaluate(() => localStorage.getItem('lgpd_cookie_preferences'));
      if (prefs && JSON.parse(prefs).functional === false && JSON.parse(prefs).essential === true) {
        summary.lgpdPassed = true;
      } else {
        failures.push('[LGPD] Cookie preferences not persisted properly after clicking Apenas Essenciais');
      }
    } else {
      failures.push('[LGPD] Cookie banner "Apenas Essenciais" button not visible');
    }

    // Practical XSS test in Contact form
    let xssTriggered = false;
    await lgpdPage.exposeFunction('__xss_probe', () => {
      xssTriggered = true;
    });
    const nameInput = lgpdPage.locator('#contact-name, input[name="name"]').first();
    if ((await nameInput.count()) > 0) {
      await nameInput.fill('<img src=x onerror="__xss_probe()">');
      await lgpdPage.waitForTimeout(200);
    }
    if (!xssTriggered) {
      summary.xssBlocked = true;
    } else {
      failures.push('[SECURITY] XSS payload executed in Contact form');
    }
    await lgpdContext.close();

    // 3. Admin Protection Test (unauthenticated /admin/dashboard must redirect to /admin)
    const adminContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const adminPage = await adminContext.newPage();
    await adminPage.goto(`${BASE_URL}/admin/dashboard`, { waitUntil: 'networkidle' });
    await adminPage.waitForTimeout(700);
    const adminUrl = adminPage.url();
    const adminRobots = await adminPage
      .locator('meta[name="robots"]')
      .getAttribute('content')
      .catch(() => '');
    if (adminUrl.endsWith('/admin') || adminUrl.endsWith('/admin/')) {
      summary.adminProtected = true;
    } else {
      failures.push(`[SECURITY] Unauthenticated /admin/dashboard did not redirect to /admin (ended at ${adminUrl})`);
    }
    if (!adminRobots || !adminRobots.includes('noindex')) {
      failures.push(`[SEO] /admin missing noindex meta tag: ${adminRobots}`);
    }
    await adminContext.close();

    // 4. Friendly 404 Page Test
    await page.goto(`${BASE_URL}/pagina/inexistente/teste-404`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const notFoundH1 = await page.locator('h1').first().textContent();
    const notFoundRobots = await page.locator('meta[name="robots"]').getAttribute('content');
    if (notFoundH1?.includes('Página não encontrada') && notFoundRobots?.includes('noindex')) {
      summary.notFoundPassed = true;
    } else {
      failures.push(`[UX/SEO] 404 page failed: h1="${notFoundH1}", robots="${notFoundRobots}"`);
    }

    // 5. Mobile & Responsive Viewport Sweep (320, 360, 390, 412, 768, 1024, 1440 px)
    const responsiveRoutes = ['/', '/contato/', '/central-de-protecao-de-dados/', '/admin'];
    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 800 });
      for (const route of responsiveRoutes) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(150);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        if (overflow) {
          failures.push(`[MOBILE] Horizontal overflow at ${width}px on ${route}`);
        }
      }
      summary.viewportsChecked++;
    }

    if (pageErrors.length > 0) {
      failures.push(...pageErrors.map((e) => `[RUNTIME] ${e}`));
    }
    if (failedLocalRequests.length > 0) {
      failures.push(...failedLocalRequests.map((e) => `[ASSET] ${e}`));
    }

    await context.close();
  } finally {
    await browser.close();
  }

  console.log('E2E_AUDIT_SUMMARY=' + JSON.stringify(summary, null, 2));
  if (failures.length > 0) {
    console.error('E2E_AUDIT_FAILURES:\n' + failures.map((f) => ' - ' + f).join('\n'));
    process.exit(1);
  }
  console.log('E2E_AUDIT_PASSED: All routes, viewports, LGPD, SEO, 404, XSS and admin auth checks passed!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
