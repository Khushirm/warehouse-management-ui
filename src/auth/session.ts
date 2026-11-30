import type { User } from '../api/types';

/**
 * The API session token is kept in localStorage so it is shared between tabs.
 * Trade-off (see DESIGN.md): an HttpOnly cookie would hide it from scripts, but
 * the UI and API are hosted on different sites, where third-party cookies are
 * unreliable. Exposure is limited by short token lifetime, server-side
 * revocation on logout/deactivation, and React's output escaping.
 */
export interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

export const SESSION_STORAGE_KEY = 'wms.session';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readSession(): Session | null {
  const raw = storage()?.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    if (!session.token || new Date(session.expiresAt).getTime() <= Date.now()) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    clearSession();
    return null;
  }
}

export function writeSession(session: Session): void {
  try {
    storage()?.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage full or blocked: the session still works for this page load.
  }
}

export function clearSession(): void {
  try {
    storage()?.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}
