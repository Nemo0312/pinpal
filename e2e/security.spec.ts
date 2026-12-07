import { expect, test } from '@playwright/test';
import { navigate, PASSPHRASE } from './helpers';

test('the app runs under its content security policy without a single violation', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/Content.Security.Policy|Refused to/i.test(message.text())) violations.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(
        `Refused to load: ${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}:${e.columnNumber} ${e.sample}`,
      );
    });
  });

  const response = await page.goto('./');
  const headers = response!.headers();
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('no-referrer');

  // Sample data covers encryption, schemas, charts, canvas photos and the coach review.
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await page.getByLabel('Confirm passphrase').fill(PASSPHRASE);
  await page.getByLabel(/I understand/).check();
  await page.getByLabel(/sample data/).check();
  await page.getByRole('button', { name: 'Create and open' }).click();
  await expect(page.getByText('Sample data added')).toBeVisible({ timeout: 60_000 });

  for (const name of ['Week', 'Training', 'Nutrition', 'Progress']) {
    await navigate(page, name);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: /Open photo/ }).first()).toBeVisible();
  await navigate(page, 'Protocol');
  await page.getByText('Sample injectable').click();
  await expect(page.getByText(/Estimated now/)).toBeVisible();

  await page.getByRole('button', { name: 'Dark mode' }).click();
  await navigate(page, 'Week');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByLabel(/I understand/)
    .check();
  const download = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

  expect(violations).toEqual([]);
});

test('framed by another page, the app hides itself even where no headers block framing', async ({
  page,
  baseURL,
}) => {
  // Like GitHub Pages: strip the headers that would normally refuse the frame.
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers() };
    delete headers['content-security-policy'];
    delete headers['x-frame-options'];
    await route.fulfill({ response, headers });
  });
  await page.goto(`${baseURL}theme-init.js`);
  await page.setContent(`<iframe src="${baseURL}" style="width:400px;height:400px"></iframe>`);
  // Either it breaks out (the whole window goes to the app) or, where the browser refuses
  // that, it stays hidden inside the frame. Never usable inside someone else's page.
  await expect
    .poll(async () => {
      if (page.url() === baseURL) return 'broke out';
      const frame = page.frames().find((f) => f !== page.mainFrame());
      const display = await frame
        ?.evaluate(() => getComputedStyle(document.documentElement).display)
        .catch(() => undefined);
      return display === 'none' ? 'hidden' : 'visible';
    })
    .toMatch(/broke out|hidden/);
});
