import { ApiClient } from './support/api';
import { credentials, storageStatePath } from './support/env';
import { expect, test } from './support/fixtures';

test.use({ storageState: storageStatePath('admin') });

async function apiLoginStatus(username: string, password: string): Promise<number> {
  const anon = await ApiClient.anonymous();
  const response = await anon.post('/api/auth/login/', { data: { username, password } });
  await anon.dispose();
  return response.status();
}

test('admin creates a technician, resets the password and removes access', async ({ page, browser }) => {
  const username = `e2e_tech_${Date.now().toString(36)}`;
  const firstPassword = `First-${crypto.randomUUID()}`;
  const secondPassword = `Second-${crypto.randomUUID()}`;

  await page.goto('/users');

  // Create
  await page.getByRole('button', { name: 'Create user' }).click();
  const create = page.getByTestId('create-user-dialog');
  await create.getByLabel('Username').fill(username);
  await create.getByLabel('First name').fill('Test');
  await create.getByLabel('Last name').fill('Technician');
  await create.getByLabel('Initial password').fill(firstPassword);
  await create.getByLabel('Confirm password').fill(firstPassword);
  await create.getByRole('button', { name: 'Create user' }).click();
  await expect(create).toBeHidden();
  await expect(page.getByTestId('notification')).toContainText(`User ${username} created as technician`);

  const row = page.getByTestId(`user-row-${username}`);
  await expect(row.getByTestId('user-role')).toHaveText('Technician');
  await expect(row.getByTestId('user-access')).toHaveText('Active');

  // The new account works in a separate browser session and has technician rights.
  const otherContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const otherPage = await otherContext.newPage();
  await otherPage.goto('/login');
  await otherPage.getByLabel('Username').fill(username);
  await otherPage.getByRole('textbox', { name: 'Password', exact: true }).fill(firstPassword);
  await otherPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(otherPage.getByTestId('current-role')).toHaveText('Technician');
  await expect(otherPage.getByRole('button', { name: 'Load pallet', exact: true })).toBeVisible();

  // Reset password: the old password stops working, the new one works.
  await row.getByRole('button', { name: `Reset password for ${username}` }).click();
  const reset = page.getByTestId('reset-password-dialog');
  await reset.getByRole('textbox', { name: 'New password', exact: true }).fill(secondPassword);
  await reset.getByLabel('Confirm new password').fill(secondPassword);
  await reset.getByRole('button', { name: 'Set password' }).click();
  await expect(reset).toBeHidden();
  expect(await apiLoginStatus(username, firstPassword)).toBe(401);
  expect(await apiLoginStatus(username, secondPassword)).toBe(200);

  // The reset also ended the other browser session.
  await otherPage.reload();
  await expect(otherPage).toHaveURL(/\/login$/);
  await otherContext.close();

  // Remove access: the user can no longer sign in.
  await row.getByRole('button', { name: `Remove access for ${username}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove access' }).click();
  await expect(row.getByTestId('user-access')).toHaveText('Access removed');
  expect(await apiLoginStatus(username, secondPassword)).toBe(401);
});

test('admin accounts cannot be changed and weak passwords are rejected', async ({ page }) => {
  await page.goto('/users');
  const adminRow = page.getByTestId(`user-row-${credentials('admin').username}`);
  await expect(adminRow).toContainText('Managed by operator');
  await expect(adminRow.getByRole('button')).toHaveCount(0);

  await page.getByRole('button', { name: 'Create user' }).click();
  const create = page.getByTestId('create-user-dialog');
  await create.getByLabel('Username').fill(`e2e_weak_${Date.now().toString(36)}`);
  await create.getByLabel('Initial password').fill('short');
  await create.getByLabel('Confirm password').fill('different');
  await create.getByRole('button', { name: 'Create user' }).click();
  await expect(create.getByText('At least 12 characters.')).toBeVisible();
  await expect(create.getByText('Passwords do not match.')).toBeVisible();

  // A long but common password passes client checks and is rejected by the API.
  await create.getByLabel('Initial password').fill('password1234');
  await create.getByLabel('Confirm password').fill('password1234');
  await create.getByRole('button', { name: 'Create user' }).click();
  await expect(create.getByText(/too common/i)).toBeVisible();
  await create.getByRole('button', { name: 'Cancel' }).click();
});
