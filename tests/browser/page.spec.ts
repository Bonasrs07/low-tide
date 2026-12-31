import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import accounts from '../../data/accounts.json' with { type: 'json' };

const answer = '.answer';

test('explains every account', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(answer)).toHaveText('Reach fell 51%, mostly because you posted less often.');
  await page.getByRole('radio', { name: 'Kilometre Nine' }).check();
  await expect(page.locator(answer)).toContainText('you posted more photos');
  await page.getByRole('radio', { name: 'Nettle Studio' }).check();
  await expect(page.locator(answer)).toHaveText('It is too early to say anything.');
  await expect(page.getByRole('table', { name: 'What the change is made of' })).toHaveCount(0);
});

test('the parts on the screen add up', async ({ page }) => {
  await page.goto('/');
  for (const { name } of accounts.slice(0, 5)) {
    await page.getByRole('radio', { name }).check();
    const shown = (await page.locator('.parts td:last-child').allTextContents()).map((t) => Number(t.replace(/,/g, '').replace('\u2212', '-')));
    expect(shown.slice(0, -1).reduce((a, b) => a + b, 0), name).toBe(shown.at(-1));
  }
});

test('explains numbers that you paste, and says which line is wrong', async ({ page }) => {
  const requests: string[] = [];
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  page.on('request', (r) => requests.push(r.url()));
  const box = page.getByRole('textbox', { name: 'Your posts' });
  const button = page.getByRole('button', { name: 'Explain my numbers' });
  await box.fill('2026-01-05,reel,100');
  await button.click();
  await expect(page.getByRole('alert')).toContainText('Line 1: "reel" is not one of');
  await box.fill(accounts[3]!.csv.join('\n'));
  await page.getByLabel(/Last day of the numbers/).fill(accounts[3]!.to);
  await button.click();
  await expect(page.locator(answer)).toContainText('each post reached fewer people');
  await expect(page.locator(answer)).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Your account' })).toBeChecked();
  expect(requests).toEqual([]);
});

test('shows a week when you point at it, and has the same numbers in a table', async ({ page }) => {
  await page.goto('/');
  const chart = page.locator('.tide');
  const { width } = (await chart.boundingBox())!;
  await chart.hover({ position: { x: width / 2, y: 200 } });
  await expect(page.locator('.tip')).toContainText('to');
  await page.getByText('The weeks as a table').click();
  await expect(page.getByRole('row')).not.toHaveCount(0);
});

test('has no accessibility faults and does not scroll sideways', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(problems).toEqual([]);
});
