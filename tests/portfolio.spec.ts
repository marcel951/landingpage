import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { site } from '../src/config/site.mjs';
import { profile } from '../src/data/profile';
import { techGroups } from '../src/data/technologies';
import { managementAreas } from '../src/data/management';
import { projects } from '../src/data/projects';
import { volunteering } from '../src/data/volunteering';

test('Startseite zeigt alle Inhalte und hat keinen horizontalen Überlauf', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const result = await page.goto('/');
  expect(result?.ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Marcel\s*Kaiser/);
  await expect(page.locator('[data-timeline-step]')).toHaveCount(profile.career.length);
  await expect(page.locator('.management__area')).toHaveCount(managementAreas.length);
  await expect(page.locator('#projekte .project')).toHaveCount(projects.length);
  const featuredProject = page.locator('#projekte .project').filter({
    has: page.getByRole('heading', { name: 'Namespaced-Modal', exact: true }),
  });
  await expect(featuredProject).toHaveCount(1);
  await expect(featuredProject.getByRole('link', { name: 'Namespaced-Modal auf GitHub öffnen' })).toHaveAttribute('href', 'https://github.com/marcel951/namespaced-modal');
  await expect(page.locator('#projekte').getByRole('heading', { name: 'Noteify', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Leansi auf GitHub öffnen' })).toHaveAttribute('href', 'https://github.com/marcel951/Leansi');
  await expect(page.locator('#ehrenamt .project')).toHaveCount(volunteering.projects.length);
  await expect(page.getByRole('heading', { name: 'IT-Governance' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('Navigation, Tech-Stack-Filter und Theme bleiben benutzbar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  const root = page.locator('html');
  const theme = page.getByRole('button', { name: 'Dunkles Farbschema' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await theme.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: 'Tech-Stack' }).click();
  await expect(page).toHaveURL(/#tech-stack$/);
  const filter = page.getByLabel('Kategorie');
  const group = techGroups.find((item) => item.id === 'monitoring')!;
  await filter.selectOption(group.id);
  await expect(page.locator('[data-tech-group]:visible')).toHaveCount(1);
  await expect(page.locator('.tech-item:visible')).toHaveCount(group.items.length);
  await filter.selectOption('all');
  await expect(page.locator('[data-tech-group]:visible')).toHaveCount(techGroups.length);
});

test('Werdegang bleibt auch vor der Einblendanimation lesbar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('[data-timeline-step]').first()).toHaveCSS('opacity', '1');
});

test('ohne JavaScript bleiben sämtliche Tech-Kategorien verfügbar', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('[data-tech-filter]')).toBeHidden();
    await expect(page.locator('[data-tech-group]:visible')).toHaveCount(techGroups.length);
  } finally {
    await context.close();
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Barrierefreiheit im ${colorScheme}-Modus (axe, WCAG A/AA)`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    await testInfo.attach('axe-results', { body: JSON.stringify(result, null, 2), contentType: 'application/json' });
    expect(result.violations).toEqual([]);
  });
}

test('interne Links, Sprungmarken und SEO-Dateien funktionieren', async ({ page, request, baseURL }) => {
  await page.goto('/');
  const links = await page.locator('a[href], link[href], script[src], img[src], meta[property="og:image"]').evaluateAll(
    (elements) => elements.map((element) => element.getAttribute('href') ?? element.getAttribute('src') ?? element.getAttribute('content') ?? ''),
  );
  const ids = await page.locator('[id]').evaluateAll((elements) => elements.map((element) => element.id));
  expect(new Set(ids).size, 'IDs müssen eindeutig sein').toBe(ids.length);
  const localOrigin = new URL(baseURL!).origin;
  const canonicalOrigin = new URL(site.url).origin;
  for (const href of new Set(links)) {
    const target = new URL(href, baseURL);
    if (!['http:', 'https:'].includes(target.protocol) || ![localOrigin, canonicalOrigin].includes(target.origin)) continue;
    if (target.pathname === '/' && target.hash) {
      expect(ids, href).toContain(decodeURIComponent(target.hash.slice(1)));
    } else {
      const response = await request.get(new URL(target.pathname + target.search, localOrigin).href);
      expect(response.ok(), `${href}: HTTP ${response.status()}`).toBe(true);
    }
  }
  const canonical = new URL('/', site.url).href;
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain(`<loc>${canonical}</loc>`);
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain(new URL('/sitemap.xml', site.url).href);
  const manifest = await request.get('/site.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).name).toBe(site.title);
});

test('404-Seite führt auch bei tiefen URLs zurück zur Startseite', async ({ page }) => {
  const response = await page.goto('/nicht-vorhanden/tiefer-pfad/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const back = page.getByRole('link', { name: 'Zurück zur Startseite' });
  await expect(back).toHaveAttribute('href', '/');
  await back.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Marcel\s*Kaiser/);
});

test('Projekte sind vor dem Tech-Stack, Fallstudien sind vorhanden', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('#projekte').evaluate(element =>
    Boolean(element.compareDocumentPosition(document.querySelector('#tech-stack')!) & Node.DOCUMENT_POSITION_FOLLOWING),
  )).toBe(true);
  await expect(page.getByRole('heading', { name: 'Namespaced-Modal', exact: true })).toBeVisible();
  await expect(page.locator('#ehrenamt .case-gallery img')).toHaveCount(2);
  await expect(page.locator('#notizen')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: 'Notizen', exact: true })).toHaveCount(0);
});

test('REPL-Teilmenge führt Eingabe aus und behandelt fehlerhafte Ausdrücke', async ({ page }) => {
  await page.goto('/');
  const demo = page.locator('[data-modal-demo]');
  await expect(demo).toBeVisible();
  const result = demo.locator('[data-modal-output]');
  await demo.getByRole('button', { name: 'Rekursion & Listen' }).click();
  await expect(result).toHaveText('4');
  await demo.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(result).toHaveText('(1 4 9)');
  await demo.getByRole('button', { name: 'Fold', exact: true }).click();
  await expect(result).toHaveText('6');
  const input = demo.getByLabel('Ausdruck');
  await input.fill('(+ (* 2 3) 4)');
  await demo.getByRole('button', { name: 'Auswerten' }).click();
  await expect(result).toHaveText('10');
  await input.fill('(+ 1 2');
  await demo.getByRole('button', { name: 'Auswerten' }).click();
  await expect(result).toContainText('Klammer fehlt');
  await input.fill('(+ 1 2) 3');
  await demo.getByRole('button', { name: 'Auswerten' }).click();
  await expect(result).toContainText('genau einen Ausdruck');
});
