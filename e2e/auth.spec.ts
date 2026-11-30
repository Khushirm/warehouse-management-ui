import { credentials, type RoleName } from './support/env';
import { expect, loginViaUi, test } from './support/fixtures';

// Every test here starts signed out.
test.use({ storageState: { cookies: [], origins: [] } });

test('rejects invalid credentials without revealing which part was wrong', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill(credentials('technician').username);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('definitely-not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password.');
  await expect(page).toHaveURL(/\/login$/);
});

test('redirects a signed-out visitor to the login page and back after signing in', async ({ page }) => {
  await page.goto('/shuttle');
  await expect(page).toHaveURL(/\/login$/);

  const { username, password } = credentials('auditor');
  await page.getByLabel('Username').fill(username);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/shuttle$/);
});

const NAVIGATION: Record<RoleName, { visible: string[]; hidden: string[]; label: string }> = {
  admin: {
    label: 'Admin',
    visible: ['Warehouse map', 'Auditor dashboard', 'Shuttle status', 'User management'],
    hidden: [],
  },
  auditor: {
    label: 'Auditor',
    visible: ['Warehouse map', 'Auditor dashboard', 'Shuttle status'],
    hidden: ['User management'],
  },
  technician: {
    label: 'Technician',
    visible: ['Warehouse map', 'Shuttle status'],
    hidden: ['Auditor dashboard', 'User management'],
  },
};

for (const [role, expected] of Object.entries(NAVIGATION) as [RoleName, (typeof NAVIGATION)[RoleName]][]) {
  test(`${role} signs in, sees only permitted navigation, and signs out`, async ({ page }) => {
    await loginViaUi(page, role);
    await expect(page.getByTestId('current-role')).toHaveText(expected.label);

    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    for (const label of expected.visible) await expect(nav.getByRole('link', { name: label })).toBeVisible();
    for (const label of expected.hidden) await expect(nav.getByRole('link', { name: label })).toHaveCount(0);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // The session is gone: protected pages redirect to login again.
    await page.goto('/warehouse');
    await expect(page).toHaveURL(/\/login$/);
  });
}
