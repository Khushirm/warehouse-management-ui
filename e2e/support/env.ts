import { existsSync, readFileSync } from 'node:fs';

/**
 * Test configuration comes only from environment variables so no credentials
 * are committed. See README.md ("Running the Playwright tests").
 *
 * For local convenience an optional, git-ignored `.env.local` is read; values
 * already present in the environment (e.g. supplied by the evaluator) win.
 */
function loadLocalEnvFile(path = '.env.local'): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match || line.trimStart().startsWith('#')) continue;
    const [, key, rawValue] = match;
    if (process.env[key] === undefined) process.env[key] = rawValue.replace(/^(['"])(.*)\1$/, '$2');
  }
}
loadLocalEnvFile();

export const UI_BASE_URL = (process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '');

export const API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export type RoleName = 'admin' | 'auditor' | 'technician';
export const ROLES: RoleName[] = ['admin', 'auditor', 'technician'];

export interface Credentials {
  username: string;
  password: string;
}

export function credentials(role: RoleName): Credentials {
  const prefix = `EVAL_${role.toUpperCase()}`;
  const username = process.env[`${prefix}_USERNAME`] || `demo_${role}`;
  const password = process.env[`${prefix}_PASSWORD`];
  if (!password) {
    throw new Error(
      `${prefix}_PASSWORD is not set. Export the same EVAL_* values used for "python manage.py seed_demo".`,
    );
  }
  return { username, password };
}

export function storageStatePath(role: RoleName): string {
  return `e2e/.auth/${role}.json`;
}

/** Unique, valid identifiers so repeated runs never collide with earlier data. */
let counter = 0;
export function uniqueId(prefix = 'E2E'): string {
  counter += 1;
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${stamp}-${counter}`;
}

export function uniqueBarcode(): string {
  counter += 1;
  return `E2E${Date.now()}${counter}`;
}
