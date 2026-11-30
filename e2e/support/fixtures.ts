import { test as base, expect, type Page } from '@playwright/test';

import { ApiClient, type PalletDto } from './api';
import { credentials, type RoleName } from './env';

interface Fixtures {
  /** Records pallets loaded by a test; they are unloaded again after the test. */
  trackPallet: (pallet: PalletDto) => PalletDto;
}

interface WorkerFixtures {
  /** API client signed in as the admin. Shared per worker to keep logins (and throttling) low. */
  adminApi: ApiClient;
  technicianApi: ApiClient;
  auditorApi: ApiClient;
}

export const test = base.extend<Fixtures, WorkerFixtures>({
  adminApi: [
    async ({}, use) => {
      const client = await ApiClient.as('admin');
      await use(client);
      await client.dispose();
    },
    { scope: 'worker' },
  ],
  technicianApi: [
    async ({}, use) => {
      const client = await ApiClient.as('technician');
      await use(client);
      await client.dispose();
    },
    { scope: 'worker' },
  ],
  auditorApi: [
    async ({}, use) => {
      const client = await ApiClient.as('auditor');
      await use(client);
      await client.dispose();
    },
    { scope: 'worker' },
  ],
  trackPallet: async ({ technicianApi }, use) => {
    const tracked: PalletDto[] = [];
    await use((pallet) => {
      tracked.push(pallet);
      return pallet;
    });
    for (const pallet of tracked) {
      await technicianApi.unloadIfPresent(pallet);
    }
  },
});

export { expect };

/** Signs in through the login form (used where a fresh session is required). */
export async function loginViaUi(page: Page, role: RoleName | { username: string; password: string }) {
  const creds = typeof role === 'string' ? credentials(role) : role;
  await page.goto('/login');
  await page.getByLabel('Username').fill(creds.username);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(creds.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/warehouse$/);
}

export function cell(page: Page, code: string) {
  return page.getByTestId(`location-${code}`);
}
