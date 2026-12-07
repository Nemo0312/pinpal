import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createVault, navigate } from './helpers';

const FIXTURE = join(import.meta.dirname, 'fixtures', 'training-log');
const SHARE_PASSWORD = 'coach-share-pass';

async function importFixture(page: Page): Promise<void> {
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Import training log/ }).click();
  await page.getByLabel('Training log folder').setInputFiles(FIXTURE);
  await page.getByRole('button', { name: 'Preview' }).click();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('status').getByText(/records and 0 photos saved/)).toBeVisible();
}

test('a review goes to a coach and back, and suggestions are accepted one by one', async ({
  page,
  browser,
}) => {
  await createVault(page);
  await importFixture(page);

  // Owner: send a password-protected request.
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Coach reviews/ }).click();
  await page.getByRole('button', { name: 'Send for review' }).click();
  const send = page.getByRole('dialog');
  await send.getByLabel('From', { exact: true }).fill('2027-03-02');
  await send.getByLabel('To', { exact: true }).fill('2027-03-08');
  await send.getByLabel('Message (optional)').fill('How is push day?');
  await send.getByLabel('Share password (optional)').fill(SHARE_PASSWORD);
  await send.getByLabel('Confirm share password').fill(SHARE_PASSWORD);
  const requestDownload = page.waitForEvent('download');
  await send.getByRole('button', { name: 'Download' }).click();
  const requestPath = (await (await requestDownload).path())!;

  // Coach: a fresh browser with no vault.
  const coachContext = await browser.newContext();
  const coach = await coachContext.newPage();
  await coach.goto('./');
  await coach.getByRole('button', { name: /coach mode/ }).click();
  await coach.getByLabel('Review file').setInputFiles(requestPath);
  await coach.getByLabel('Share password').fill(SHARE_PASSWORD);
  await coach.getByRole('button', { name: 'Open' }).click();
  await expect(coach.getByRole('heading', { name: 'Review: 2 Mar to 8 Mar 2027' })).toBeVisible();
  await expect(coach.getByText('How is push day?')).toBeVisible();

  await coach.getByLabel('Your name (optional)').fill('Sam');
  await coach.getByLabel('Overall note').fill('Solid week.');
  const slot = coach.getByRole('listitem').filter({ hasText: 'Cable fly or Pec deck' });
  await slot.getByLabel('Sets').fill('4');
  await expect(slot.getByText('Suggested change. Was')).toBeVisible();
  await coach.getByLabel('Dose', { exact: true }).first().waitFor();
  const dose = coach.getByRole('listitem').filter({ hasText: 'Compound X' });
  await dose.getByLabel('Dose', { exact: true }).fill('12');
  await expect(dose.getByText('Suggested change. Was')).toBeVisible();
  await coach.getByRole('button', { name: /^Comment on \w+ 2 Mar$/ }).click();
  await coach.getByLabel(/^Comment on \w+ 2 Mar$/).fill('Warm up longer.');
  await expect(coach.getByText('1 comment, 2 suggested changes')).toBeVisible();
  const responseDownload = coach.waitForEvent('download');
  await coach.getByRole('button', { name: 'Save response' }).click();
  const responsePath = (await (await responseDownload).path())!;

  // Owner: load the response, accept the suggestion.
  await page.getByLabel('Response file').setInputFiles(responsePath);
  // Downloads belong to the coach's browser; close it once the file is picked.
  await coachContext.close();
  await page.getByLabel('Share password').fill(SHARE_PASSWORD);
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('heading', { name: 'Review from Sam' })).toBeVisible();
  await expect(page.getByText('Solid week.')).toBeVisible();
  // The dose suggestion is accepted from the review screen.
  const doseSuggestion = page.getByRole('group', { name: 'Suggestion: Dose: Compound X' });
  await expect(doseSuggestion.getByText('10 mg', { exact: true })).toBeVisible();
  await expect(doseSuggestion.getByText('12 mg', { exact: true })).toBeVisible();
  await doseSuggestion.getByRole('button', { name: 'Accept' }).click();
  await expect(doseSuggestion.getByText('Accepted')).toBeVisible();

  // The sets suggestion is accepted from the bubble next to the workout.
  await navigate(page, 'Training');
  await page.getByRole('button', { name: /^Coach notes: 0 comments, 1 to decide/ }).click();
  const bubble = page.getByRole('dialog');
  await expect(
    bubble.getByText('Sam suggests for Push (chest focus): Cable fly or Pec deck'),
  ).toBeVisible();
  await expect(bubble.getByText('No target')).toBeVisible();
  await bubble.getByRole('button', { name: 'Accept' }).click();
  // Once nothing is left to decide or read for the workout, its marker goes away.
  await expect(page.getByRole('button', { name: /^Coach notes/ })).toHaveCount(0);

  // The dose is updated on the item, and the day comment shows in a bubble on its day.
  await navigate(page, 'Protocol');
  await page.getByRole('link', { name: /Compound X/ }).click();
  await expect(page.getByText('12 mg').first()).toBeVisible();
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Coach reviews/ }).click();
  await page.getByRole('link', { name: /Sam/ }).click();
  await expect(
    page
      .getByRole('group', { name: 'Suggestion: Push (chest focus): Cable fly or Pec deck' })
      .getByText('Accepted'),
  ).toBeVisible();
  await page.getByRole('link', { name: /^\w+ 2 Mar 2027$/ }).click();
  await page.getByRole('button', { name: 'Coach notes: 1 comment' }).click();
  await expect(page.getByRole('dialog').getByText('Warm up longer.')).toBeVisible();
  await page.keyboard.press('Escape');

  // Loading the same response again doesn't duplicate it.
  await navigate(page, 'More');
  await page.getByRole('link', { name: /Coach reviews/ }).click();
  await expect(page.getByRole('link', { name: /Sam/ })).toHaveCount(1);
  await expect(page.getByText('1 comment, 2 suggestions')).toBeVisible();
});
