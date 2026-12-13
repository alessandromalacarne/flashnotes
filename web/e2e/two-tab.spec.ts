import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function createNote(page: Page, content: string): Promise<void> {
  const box = page.getByRole('textbox', { name: 'New note' });
  await box.fill(content);
  await box.press('Shift+Enter');
  await expect(page.getByText('note saved')).toBeVisible();
}

test('two anonymous tabs share one database', async ({ browser }) => {
  const context = await browser.newContext();
  const tabA = await context.newPage();
  const tabB = await context.newPage();

  await tabA.goto('/app');
  await tabB.goto('/app/groups');

  // Tab A writes; tab B reads without hitting the storage-unavailable error.
  await createNote(tabA, 'buy coffee @home');
  await expect(tabA.getByRole('alert')).toHaveCount(0);

  await tabB.reload();
  await expect(
    tabB.getByRole('listitem', { name: '@home (1 note)' }),
  ).toBeVisible();
  await expect(tabB.getByRole('alert')).toHaveCount(0);

  // Tab B writes into the same group; tab A reloads to see it.
  await tabB.goto('/app/group/home');
  await createNote(tabB, 'water the plants @home');
  await expect(tabB.getByRole('alert')).toHaveCount(0);

  await tabA.goto('/app/group/home');
  await expect(tabA.getByText('buy coffee')).toBeVisible();
  await expect(tabA.getByText('water the plants')).toBeVisible();
  await expect(tabA.getByText('2 notes')).toBeVisible();
  await expect(tabA.getByRole('alert')).toHaveCount(0);

  await context.close();
});

test('second tab starts after the first one wrote', async ({ browser }) => {
  const context = await browser.newContext();

  const first = await context.newPage();
  await first.goto('/app');
  await createNote(first, 'buy tea @work');
  await expect(first.getByRole('alert')).toHaveCount(0);

  // The regression: with a dedicated Worker per tab, the SAH pool lock made
  // this open fail with "Local storage is unavailable".
  const second = await context.newPage();
  await second.goto('/app/groups');
  await expect(
    second.getByRole('listitem', { name: '@work (1 note)' }),
  ).toBeVisible();
  await expect(second.getByRole('alert')).toHaveCount(0);

  await second.goto('/app');
  await createNote(second, 'plan the sprint @work');
  await expect(second.getByRole('alert')).toHaveCount(0);

  await first.reload();
  await first.goto('/app/group/work');
  await expect(first.getByText('buy tea')).toBeVisible();
  await expect(first.getByText('plan the sprint')).toBeVisible();
  await expect(first.getByText('2 notes')).toBeVisible();
  await expect(first.getByRole('alert')).toHaveCount(0);

  await context.close();
});

test('follower takes over when the leader tab closes', async ({ browser }) => {
  const context = await browser.newContext();

  const leader = await context.newPage();
  await leader.goto('/app');
  await createNote(leader, 'buy coffee @home');

  const follower = await context.newPage();
  await follower.goto('/app/groups');
  await expect(
    follower.getByRole('listitem', { name: '@home (1 note)' }),
  ).toBeVisible();

  await leader.close();

  // The follower must notice the router's new election, not stay pointed at
  // the dead leader. Reloading retries until the takeover lands.
  await expect
    .poll(
      async () => {
        await follower.reload();
        // Give this attempt time to settle: a freshly elected leader may
        // still be booting its worker on the first tries.
        await follower
          .getByRole('listitem', { name: '@home (1 note)' })
          .waitFor({ state: 'visible', timeout: 3_000 })
          .catch(() => undefined);
        const failed = await follower.getByRole('alert').count();
        const listed = await follower
          .getByRole('listitem', { name: '@home (1 note)' })
          .isVisible()
          .catch(() => false);
        return failed === 0 && listed;
      },
      { timeout: 20_000 },
    )
    .toBe(true);

  await follower.goto('/app');
  await createNote(follower, 'water the plants @home');
  await expect(follower.getByRole('alert')).toHaveCount(0);

  await follower.goto('/app/group/home');
  await expect(follower.getByText('buy coffee')).toBeVisible();
  await expect(follower.getByText('water the plants')).toBeVisible();
  await expect(follower.getByText('2 notes')).toBeVisible();

  await context.close();
});
