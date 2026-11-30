import { storageStatePath } from './support/env';
import { cell, expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('auditor') });

test('changes made in another session appear on the map within five seconds', async ({
  page,
  technicianApi,
  trackPallet,
}) => {
  const target = await technicianApi.takeFreeLocation();

  await page.goto('/warehouse');
  await expect(cell(page, target)).toHaveAttribute('data-state', 'free');
  await expect(page.getByTestId('summary-occupied')).toBeVisible();
  const occupiedBefore = Number((await page.getByTestId('summary-occupied').innerText()).replace(/\D/g, ''));

  // Another user (technician, via the API) loads a pallet.
  const pallet = trackPallet(await technicianApi.load(target));
  await expect(cell(page, target)).toHaveAttribute('data-state', 'occupied', { timeout: 5_000 });
  await expect(page.getByTestId('summary-occupied')).toHaveText(`Occupied: ${occupiedBefore + 1}`, { timeout: 5_000 });

  // ...and then unloads it again.
  expect((await technicianApi.unloadRaw(target, pallet.id)).ok()).toBeTruthy();
  await expect(cell(page, target)).toHaveAttribute('data-state', 'free', { timeout: 5_000 });
});
