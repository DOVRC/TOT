import { expect, test } from '@playwright/test';

test('app shell loads without backend dependency', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('TOT').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'AI Diagnostics' })).toBeVisible();
  await page.getByRole('link', { name: 'AI Diagnostics' }).click();
  await expect(page.getByText('Hybrid feasibility vertical slice')).toBeVisible();
});
