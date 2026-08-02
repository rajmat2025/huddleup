import { expect, test } from '@playwright/test';

test('admin shell renders and is excluded from search indexing', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'HuddleUp Admin' })).toBeVisible();

  const robots = page.locator('meta[name="robots"]');
  await expect(robots).toHaveAttribute('content', /noindex/);
});
