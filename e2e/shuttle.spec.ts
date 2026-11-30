import { storageStatePath } from './support/env';
import { expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('technician') });

test('shuttle page shows the identifier, status and battery stored in the database', async ({
  page,
  technicianApi,
}) => {
  const shuttle = await technicianApi.json<{ identifier: string; status_label: string; battery_percent: number }>(
    await technicianApi.context.get('/api/shuttle/'),
  );

  await page.goto('/shuttle');
  await expect(page.getByTestId('shuttle-identifier')).toHaveText(shuttle.identifier);
  await expect(page.getByTestId('shuttle-status')).toHaveText(shuttle.status_label);
  await expect(page.getByTestId('shuttle-battery')).toHaveText(`${shuttle.battery_percent}%`);
  await expect(page.getByRole('progressbar', { name: 'Battery level' })).toHaveAttribute(
    'aria-valuenow',
    String(shuttle.battery_percent),
  );
});
