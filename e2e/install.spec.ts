import { expect, test } from '@playwright/test';
import { BRAND } from './brand';

test('where the browser offers it, Install the app uses its own prompt', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: string }>;
    };
    event.prompt = async () => {
      (window as unknown as { prompted: boolean }).prompted = true;
    };
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(event);
  });
  await page.getByRole('button', { name: 'Install the app' }).click();
  await expect(
    page.getByText(`Installed. Open ${BRAND.shortName} from your home screen`),
  ).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { prompted?: boolean }).prompted)).toBe(
    true,
  );
});

test('opened from the home screen, the install help is hidden', async ({ page }) => {
  await page.emulateMedia({ media: 'screen' });
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query: string) =>
      query === '(display-mode: standalone)'
        ? ({ matches: true, media: query } as MediaQueryList)
        : original(query);
  });
  await page.goto('./');
  await expect(
    page.getByRole('button', { name: 'Unlock' }).or(page.getByText('Create your passphrase')),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /home screen|Install the app/ })).toHaveCount(0);
});

test('on a computer the iPhone home-screen notice stays out of the way', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Create your passphrase')).toBeVisible();
  await expect(page.getByText(/On iPhone or iPad\?/)).toHaveCount(0);
});
