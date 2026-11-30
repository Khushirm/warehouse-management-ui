import { ApiClient } from './support/api';
import { storageStatePath } from './support/env';
import { cell, expect, test } from './support/fixtures';

test.describe('API enforces roles independently of the UI', () => {
  test('anonymous requests are rejected with 401', async () => {
    const anon = await ApiClient.anonymous();
    for (const path of ['/api/warehouse/', '/api/shuttle/', '/api/dashboard/', '/api/users/']) {
      expect((await anon.get(path)).status(), path).toBe(401);
    }
    await anon.dispose();
  });

  test('auditor is read-only', async ({ auditorApi }) => {
    expect((await auditorApi.context.get('/api/dashboard/')).status()).toBe(200);
    const load = await auditorApi.loadRaw({
      pallet_number: 'AUDIT-1',
      barcode: 'AUDIT0001',
      product_name: 'x',
      quantity: 1,
      location: 'E5',
    });
    expect(load.status()).toBe(403);
    expect((await auditorApi.unloadRaw('B2', 1)).status()).toBe(403);
    expect((await auditorApi.context.get('/api/users/')).status()).toBe(403);
  });

  test('technician cannot open the dashboard or manage users', async ({ technicianApi }) => {
    expect((await technicianApi.context.get('/api/dashboard/')).status()).toBe(403);
    expect((await technicianApi.context.get('/api/users/')).status()).toBe(403);
    const create = await technicianApi.context.post('/api/users/', {
      data: { username: 'should_not_exist', role: 'technician', password: 'Some-Strong-Pass-1' },
    });
    expect(create.status()).toBe(403);
  });

  test('admin can reach every area', async ({ adminApi }) => {
    for (const path of ['/api/warehouse/', '/api/dashboard/', '/api/users/', '/api/shuttle/']) {
      expect((await adminApi.context.get(path)).status(), path).toBe(200);
    }
  });
});

test.describe('auditor UI', () => {
  test.use({ storageState: storageStatePath('auditor') });

  test('can inspect pallet details but has no stock actions', async ({ page, auditorApi }) => {
    const occupied = (await auditorApi.warehouse()).locations.find((l) => l.pallet);
    test.skip(!occupied, 'Needs at least one occupied location');

    await page.goto('/warehouse');
    await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0);

    await cell(page, occupied!.code).click();
    await expect(page.getByTestId('detail-pallet-number')).toHaveText(occupied!.pallet!.pallet_number);
    await expect(page.getByRole('button', { name: /Unload/ })).toHaveCount(0);
  });
});

test.describe('technician UI', () => {
  test.use({ storageState: storageStatePath('technician') });

  test('is shown an access message for admin/auditor pages', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByTestId('forbidden')).toBeVisible();
    await page.goto('/users');
    await expect(page.getByTestId('forbidden')).toBeVisible();
  });
});
