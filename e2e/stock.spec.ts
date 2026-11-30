import type { Page } from '@playwright/test';

import { storageStatePath, uniqueBarcode, uniqueId } from './support/env';
import { cell, expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('technician') });

async function chooseLocation(page: Page, code: string) {
  await page.getByRole('combobox', { name: /Destination storage location/ }).click();
  await page.getByRole('option', { name: code, exact: true }).click();
}

test('technician loads a pallet through the dialog and the map shows it', async ({ page, technicianApi }) => {
  const target = await technicianApi.takeFreeLocation();
  const palletNumber = uniqueId();
  const barcode = uniqueBarcode();

  await page.goto('/warehouse');
  await expect(cell(page, target)).toHaveAttribute('data-state', 'free');

  await page.getByRole('button', { name: 'Load pallet', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });
  await dialog.getByLabel('Pallet number').fill(palletNumber.toLowerCase()); // normalised to upper case
  await dialog.getByLabel('Barcode').fill(barcode);
  await dialog.getByLabel('Item / product name').fill('Playwright widgets');
  await dialog.getByLabel('Quantity').fill('48');
  await chooseLocation(page, target);
  await dialog.getByRole('button', { name: 'Load pallet' }).click();

  try {
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('notification')).toContainText(`Pallet ${palletNumber} loaded into ${target}`);

    // Map and details reflect the new state.
    await expect(cell(page, target)).toHaveAttribute('data-state', 'occupied');
    await expect(cell(page, target)).toHaveAccessibleName(`${target}: occupied by pallet ${palletNumber}`);
    await expect(page.getByTestId('details-location')).toHaveText(target);
    await expect(page.getByTestId('detail-pallet-number')).toHaveText(palletNumber);
    await expect(page.getByTestId('detail-barcode')).toHaveText(barcode);
    await expect(page.getByTestId('detail-product')).toHaveText('Playwright widgets');
    await expect(page.getByTestId('detail-quantity')).toHaveText('48');

    // And the backend really stored it.
    const stored = (await technicianApi.location(target)).pallet;
    expect(stored).toMatchObject({ pallet_number: palletNumber, barcode, quantity: 48, status: 'in_stock' });
  } finally {
    const stored = (await technicianApi.location(target)).pallet;
    if (stored?.pallet_number === palletNumber) await technicianApi.unloadRaw(target, stored.id);
  }
});

test('technician unloads a pallet and the location becomes free', async ({ page, technicianApi, trackPallet }) => {
  const target = await technicianApi.takeFreeLocation();
  const pallet = trackPallet(await technicianApi.load(target, { product_name: 'To be unloaded' }));

  await page.goto('/warehouse');
  await cell(page, target).click();
  await expect(page.getByTestId('detail-pallet-number')).toHaveText(pallet.pallet_number);

  await page.getByRole('button', { name: 'Unload to A1' }).click();
  const dialog = page.getByRole('dialog', { name: `Unload ${target}?` });
  await expect(dialog).toContainText(pallet.pallet_number);
  await dialog.getByRole('button', { name: 'Confirm unload' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('notification')).toContainText(`Pallet ${pallet.pallet_number} unloaded from ${target}`);
  await expect(cell(page, target)).toHaveAttribute('data-state', 'free');
  await expect(page.getByTestId('details-state')).toHaveText('Free');

  const location = await technicianApi.location(target);
  expect(location.pallet).toBeNull();
});

test('load dialog validates input and reports a pallet number already in stock', async ({
  page,
  technicianApi,
  trackPallet,
}) => {
  const existingAt = await technicianApi.takeFreeLocation();
  const existing = trackPallet(await technicianApi.load(existingAt));
  const freeTarget = await technicianApi.takeFreeLocation([existingAt]);

  await page.goto('/warehouse');
  await page.getByRole('button', { name: 'Load pallet', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });

  // Client-side validation: nothing is sent while required fields are empty/invalid.
  await dialog.getByLabel('Quantity').fill('0');
  await dialog.getByRole('button', { name: 'Load pallet' }).click();
  await expect(dialog.getByText('Enter the pallet number.')).toBeVisible();
  await expect(dialog.getByText('Quantity must be between 1 and 100,000.')).toBeVisible();
  await expect(dialog.getByText('Choose a destination.')).toBeVisible();

  // Server-side rule: pallet numbers must be unique among pallets in stock.
  await dialog.getByLabel('Pallet number').fill(existing.pallet_number);
  await dialog.getByLabel('Barcode').fill(uniqueBarcode());
  await dialog.getByLabel('Item / product name').fill('Duplicate attempt');
  await dialog.getByLabel('Quantity').fill('5');
  await chooseLocation(page, freeTarget);
  await dialog.getByRole('button', { name: 'Load pallet' }).click();

  await expect(dialog.getByTestId('load-error')).toContainText(`Pallet ${existing.pallet_number} is already in stock`);
  await expect(dialog.getByLabel('Pallet number')).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // Nothing was stored at the chosen destination.
  expect((await technicianApi.location(freeTarget)).pallet).toBeNull();
  await expect(cell(page, freeTarget)).toHaveAttribute('data-state', 'free');
});

test('API rejects loading into an occupied location or the transfer point', async ({ technicianApi, trackPallet }) => {
  const target = await technicianApi.takeFreeLocation();
  trackPallet(await technicianApi.load(target));

  const occupied = await technicianApi.loadRaw({
    pallet_number: uniqueId(),
    barcode: uniqueBarcode(),
    product_name: 'x',
    quantity: 1,
    location: target,
  });
  expect(occupied.status()).toBe(409);
  expect((await occupied.json()).code).toBe('location_occupied');

  const transfer = await technicianApi.loadRaw({
    pallet_number: uniqueId(),
    barcode: uniqueBarcode(),
    product_name: 'x',
    quantity: 1,
    location: 'A1',
  });
  expect(transfer.status()).toBe(400);
  expect((await transfer.json()).field_errors.location).toBeTruthy();
});

test('unload is refused when another session replaced the pallet in the meantime', async ({
  page,
  technicianApi,
  trackPallet,
}) => {
  const target = await technicianApi.takeFreeLocation();
  const original = await technicianApi.load(target);

  await page.goto('/warehouse');
  await cell(page, target).click();
  await page.getByRole('button', { name: 'Unload to A1' }).click();
  const dialog = page.getByRole('dialog', { name: `Unload ${target}?` });
  await expect(dialog).toContainText(original.pallet_number);

  // Another session unloads it and stores a different pallet in the same place.
  expect((await technicianApi.unloadRaw(target, original.id)).ok()).toBeTruthy();
  const replacement = trackPallet(await technicianApi.load(target));

  await dialog.getByRole('button', { name: 'Confirm unload' }).click();
  await expect(dialog.getByTestId('unload-error')).toContainText('has changed since you selected it');

  // The replacement pallet was not touched.
  expect((await technicianApi.location(target)).pallet?.id).toBe(replacement.id);
});
