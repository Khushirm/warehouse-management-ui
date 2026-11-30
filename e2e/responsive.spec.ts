import { storageStatePath } from './support/env';
import { cell, expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('technician'), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('map and navigation are usable on a phone-sized screen', async ({ page, technicianApi }) => {
  await page.goto('/warehouse');
  await expect(page.getByTestId('warehouse-grid')).toBeVisible();

  // All 25 cells render inside the viewport width, with no horizontal page scroll.
  const cells = page.getByTestId('warehouse-grid').locator('[data-testid^="location-"]');
  await expect(cells).toHaveCount(25);
  const box = await cell(page, 'E5').boundingBox();
  expect(box && box.x + box.width).toBeLessThanOrEqual(390);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Status is conveyed by text, not only colour.
  const occupied = (await technicianApi.warehouse()).locations.find((l) => l.pallet);
  if (occupied) await expect(cell(page, occupied.code)).toContainText('Occupied');
  await expect(cell(page, 'A1')).toContainText('Transfer');

  // Navigation lives in a drawer behind the menu button.
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Shuttle status' }).click();
  await expect(page).toHaveURL(/\/shuttle$/);
  await expect(page.getByTestId('shuttle-identifier')).toBeVisible();
});
