import { expect, test } from '@playwright/test';

test('someone sent to sign in from an invite comes back to it after signing up', async ({ page }) => {
  const run = Date.now().toString(36);
  await page.goto('/login?next=/invite/no-such-token');
  await page.getByRole('link', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/signup\?next=/);

  await page.getByLabel('Full name').fill('Invited Person');
  await page.getByLabel('Work email').fill(`invited-${run}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('Sup3r-secret-pass');
  await page.getByLabel('Confirm password').fill('Sup3r-secret-pass');
  await page.locator('label.check .box').click(); // the real checkbox is visually hidden
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/invite\/no-such-token$/);
});
