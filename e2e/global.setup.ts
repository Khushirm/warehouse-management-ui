import { expect, test as setup } from '@playwright/test';

import { ApiClient } from './support/api';
import { API_BASE_URL, ROLES, credentials, storageStatePath } from './support/env';

setup('API is reachable and healthy', async () => {
  const anon = await ApiClient.anonymous();
  const response = await anon.get('/health/');
  expect(response.ok(), `API health check failed at ${API_BASE_URL}/health/`).toBeTruthy();
  await anon.dispose();
});

setup('remove pallets left by interrupted earlier runs', async () => {
  // Only pallets created by this suite (pallet numbers starting "E2E-") are touched.
  const tech = await ApiClient.as('technician');
  const state = await tech.warehouse();
  for (const location of state.locations) {
    if (location.pallet?.pallet_number.startsWith('E2E-')) {
      await tech.unloadRaw(location.code, location.pallet.id);
    }
  }
  await tech.dispose();
});

for (const role of ROLES) {
  setup(`sign in as ${role} and save session`, async ({ page }) => {
    const { username, password } = credentials(role);
    await page.goto('/login');
    await page.getByLabel('Username').fill(username);
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/warehouse$/);
    await expect(page.getByTestId('warehouse-grid')).toBeVisible();
    await page.context().storageState({ path: storageStatePath(role) });
  });
}
