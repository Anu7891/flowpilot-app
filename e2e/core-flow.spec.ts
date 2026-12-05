import { expect, test, type Page } from '@playwright/test';

/** Resolves once the API has answered a write, so a reload can't race it. */
const saved = (page: Page, method: string, path: RegExp) =>
  page.waitForResponse((r) => r.request().method() === method && path.test(new URL(r.url()).pathname) && r.ok());

test('signup, create a workspace and project, then add and move a task', async ({ page }) => {
  const run = Date.now().toString(36);
  const workspace = `E2E ${run}`;
  const slug = `e2e-${run}`;
  const taskTitle = 'Write the release notes';

  await test.step('sign up', async () => {
    await page.goto('/signup');
    await page.getByLabel('Full name').fill('Test Pilot');
    await page.getByLabel('Work email').fill(`pilot-${run}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('Sup3r-secret-pass');
    await page.getByLabel('Confirm password').fill('Sup3r-secret-pass');
    await page.locator('label.check .box').click(); // the real checkbox is visually hidden
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/onboarding/);
  });

  await test.step('create a workspace through onboarding', async () => {
    const next = page.getByRole('button', { name: 'Continue', exact: true });
    await next.click();
    await page.getByLabel('Workspace name').fill(workspace);
    await expect(page.getByLabel('Workspace URL')).toHaveValue(slug);
    await next.click();
    await page.getByRole('button', { name: 'Skip for now' }).click();
    for (const heading of [/describes your role/, /want to do with FlowPilot/, /Make it yours/]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      await next.click();
    }
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await page.getByRole('button', { name: 'Go to dashboard' }).click();
    await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));
  });

  await test.step('create a project', async () => {
    await page.goto(`/w/${slug}/projects`);
    // Scoped to <main>: the sidebar's "+" is also called "New project".
    await page.getByRole('main').getByRole('button', { name: 'New project' }).first().click();
    await page.getByLabel('Name', { exact: true }).fill('Launch');
    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page).toHaveURL(/\/projects\/[a-z0-9]+$/);
  });

  const backlog = page.getByRole('group', { name: 'Backlog' });
  const todo = page.getByRole('group', { name: 'To do' });

  await test.step('add a task by typing', async () => {
    await page.getByRole('button', { name: 'Add work item' }).click();
    const box = page.getByPlaceholder(/Task title/);
    await box.pressSequentially(taskTitle); // real keystrokes, not fill()
    await expect(box).toHaveValue(taskTitle);
    const created = saved(page, 'POST', /\/tasks$/);
    await box.press('Enter');
    await created;
    await box.press('Escape');
    await expect(backlog.getByText(taskTitle)).toBeVisible();
  });

  await test.step('drag it to To do and check it persisted', async () => {
    const moved = saved(page, 'PATCH', /\/tasks\/[^/]+$/);
    await backlog.getByText(taskTitle).dragTo(todo);
    await moved;
    await page.reload();
    await expect(todo.getByText(taskTitle)).toBeVisible();
    await expect(backlog.getByText(taskTitle)).toHaveCount(0);
  });

  await test.step('move it with the keyboard', async () => {
    const card = todo.getByRole('button', { name: new RegExp(taskTitle) });
    await card.focus();
    const moved = saved(page, 'PATCH', /\/tasks\/[^/]+$/);
    await card.press('Alt+ArrowRight');
    await moved;
    const inProgress = page.getByRole('group', { name: 'In progress' });
    await expect(inProgress.getByRole('button', { name: new RegExp(taskTitle) })).toBeFocused();
  });
  await test.step('open and close the task and the new-project dialog from the keyboard', async () => {
    const card = page.getByRole('button', { name: new RegExp(taskTitle) });
    await card.press('Enter');
    const panel = page.getByRole('dialog', { name: `Task: ${taskTitle}` });
    await expect(panel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(card).toBeFocused();

    await test.step('page back through a long comment thread', async () => {
      const list = page.waitForResponse((r) => /\/tasks$/.test(new URL(r.url()).pathname) && r.ok());
      await page.reload();
      const { data } = await (await list).json();
      const taskId = data.find((t: { title: string }) => t.title === taskTitle).id;
      for (let i = 1; i <= 31; i++) {
        const res = await page.request.post(`/api/v1/tasks/${taskId}/comments`, { data: { message: `Note #${i}.` } });
        expect(res.ok()).toBeTruthy();
      }
      await card.press('Enter');
      await expect(panel.getByText('Note #31.')).toBeVisible();
      await expect(panel.getByText('Note #1.')).toHaveCount(0);
      await panel.getByRole('button', { name: 'Show older comments' }).click();
      await expect(panel.getByText('Note #1.')).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Show older comments' })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
    });

    await test.step('open the inbox, and a task by deep link', async () => {
      const boardUrl = page.url().split('?')[0];
      const list = page.waitForResponse((r) => /\/tasks$/.test(new URL(r.url()).pathname) && r.ok());
      await page.reload();
      const { data } = await (await list).json();
      const taskId = data.find((t: { title: string }) => t.title === taskTitle).id;
      await page.locator('aside').getByRole('button', { name: 'Inbox' }).click();
      await expect(page.getByText('You’re all caught up.')).toBeVisible();
      await page.goto(`${boardUrl}?task=${taskId}`);
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
    });

    await test.step('a saved default view is used when the project opens', async () => {
      const boardUrl = page.url().split('?')[0];
      const res = await page.request.patch(`/api/v1/workspaces/${slug}/settings`, { data: { defaultView: 'list' } });
      expect(res.ok()).toBeTruthy();
      await page.goto(boardUrl);
      await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Board view' }).click();
      await expect(page.getByRole('group', { name: 'Backlog' })).toBeVisible();
    });

    await test.step('the home page lists recent activity with links', async () => {
      await page.goto(`/w/${slug}`);
      const feed = page.getByRole('region', { name: 'Recent activity' });
      await expect(feed.getByRole('link', { name: taskTitle }).first()).toBeVisible();
      await feed.getByRole('link', { name: taskTitle }).first().click();
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
    });

    await page.locator('aside').getByRole('button', { name: 'New project' }).click();
    await expect(page.getByRole('dialog', { name: 'Create project' })).toBeVisible();
    await expect(page).toHaveURL(/\/projects$/);
  });
});
