import { storageStatePath } from './support/env';
import { expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('auditor') });

interface DashboardDto {
  summary: { occupied: number; free: number; storage_capacity: number; units_in_stock: number };
  history: { date: string; occupied: number; free: number; is_today: boolean }[];
}

test('dashboard counts, 7-day history and stock table agree with the API and the map', async ({ page, auditorApi }) => {
  const api = await auditorApi.json<DashboardDto>(await auditorApi.context.get('/api/dashboard/'));
  const warehouse = await auditorApi.warehouse();

  await page.goto('/dashboard');
  await expect(page.getByTestId('stat-occupied')).toHaveText(String(api.summary.occupied));
  await expect(page.getByTestId('stat-free')).toHaveText(String(api.summary.free));
  expect(api.summary.occupied + api.summary.free).toBe(24);
  expect(api.summary.occupied).toBe(warehouse.summary.occupied);

  // Seven daily points; the last one is today's live value and equals current occupancy.
  expect(api.history).toHaveLength(7);
  expect(api.history.at(-1)).toMatchObject({ is_today: true, occupied: api.summary.occupied });
  for (const point of api.history) expect(point.occupied + point.free).toBe(24);

  await expect(page.getByTestId('history-definition')).toContainText('end of that day');
  await expect(page.getByTestId('occupancy-chart').locator('svg').first()).toBeVisible();

  await page.getByRole('button', { name: 'Chart data table' }).click();
  const rows = page.getByTestId('history-table').locator('tbody tr');
  await expect(rows).toHaveCount(7);
  await expect(rows.last()).toContainText('(today, live)');
  await expect(rows.last().locator('td').nth(1)).toHaveText(String(api.summary.occupied));

  // One row per pallet currently in stock.
  await expect(page.getByTestId('stock-table').locator('tbody tr')).toHaveCount(Math.max(api.summary.occupied, 1));
});
