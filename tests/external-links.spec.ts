import { test, expect } from '@playwright/test';
import { site } from '../src/config/site.mjs';

test('öffentliche externe Links prüfen @external', async ({ page, request, baseURL }, testInfo) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const hrefs = await page.locator('a[href]').evaluateAll(
    (links) => links.map((link) => (link as HTMLAnchorElement).href),
  );
  const local = new URL(baseURL!).origin;
  const canonical = new URL(site.url).origin;
  const external = [...new Set(hrefs)].filter((href) => {
    const url = new URL(href);
    return ['http:', 'https:'].includes(url.protocol) && ![local, canonical].includes(url.origin);
  });
  const results = await Promise.all(external.map(async (url) => {
    let last = 'unbekannt';
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await request.get(url, { timeout: 10_000, maxRedirects: 5, failOnStatusCode: false });
        const status = response.status();
        await response.dispose();
        last = `HTTP ${status}`;
        if (status >= 200 && status < 400) return { url, result: 'ok', detail: last };
        if (attempt === 1 && (status === 404 || status === 410)) return { url, result: 'broken', detail: last };
      } catch (error) {
        last = error instanceof Error ? error.message : String(error);
      }
    }
    // Rate-Limits, Bot-Schutz und Netzfehler sind keine bestätigten defekten Links.
    return { url, result: 'inconclusive', detail: last };
  }));
  await testInfo.attach('external-links', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
  for (const item of results.filter((item) => item.result === 'inconclusive')) {
    console.warn(`Nicht eindeutig prüfbar: ${item.url} (${item.detail})`);
    testInfo.annotations.push({ type: 'warning', description: `${item.url}: ${item.detail}` });
  }
  expect(results.filter((item) => item.result === 'broken'), 'Bestätigt defekte externe Links').toEqual([]);
});
