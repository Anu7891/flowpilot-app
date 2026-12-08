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

test('sign out ends the session, and "remember me" off gives a browser-session cookie', async ({ page, context }) => {
  const email = `leaver-${Date.now().toString(36)}@example.com`;
  const password = 'Sup3r-secret-pass';
  const session = async () => (await context.cookies()).find((c) => c.name === 'fp_session');
  const slug = email.split('@')[0];

  // Set up an account through the API, from inside the page so the browser keeps the cookie.
  await page.goto('/login');
  const statuses = await page.evaluate(async (bodies) => {
    const send = async ([path, body]: readonly [string, object]) =>
      (await fetch(path, { method: 'POST', body: JSON.stringify(body) })).status;
    return [await send(bodies[0]), await send(bodies[1])];
  }, [
    ['/api/v1/auth/signup', { name: 'Leaver', email, password }],
    ['/api/v1/workspaces', { name: 'Leaving', slug }],
  ] as const);
  expect(statuses).toEqual([201, 201]);

  await page.goto(`/w/${slug}/projects`);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await session()).toBeUndefined();

  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.locator('#li-pass').fill(password);
  await page.getByText('Remember me for 30 days').click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/w\//);
  expect((await session())?.expires).toBe(-1);
});
