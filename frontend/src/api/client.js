const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const SESSION_STORAGE_KEY = 'ben-younes.session';
const REFRESH_MARGIN_MS = 60_000;

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Please check that the API is running and try again.';

/** Persists { user, access_token, refresh_token, expires_at } in localStorage. */
export const sessionStore = {
  key: SESSION_STORAGE_KEY,
  get() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    } catch {
      return null;
    }
  },
  set(session) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  },
  clear() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  },
};

const sessionExpiredListeners = new Set();

/** Subscribes to forced sign-outs (expired or revoked sessions). Returns an unsubscribe function. */
export const onSessionExpired = (listener) => {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
};

const expireSession = () => {
  sessionStore.clear();
  sessionExpiredListeners.forEach((listener) => listener());
};

// Concurrent requests share a single refresh call.
let pendingRefresh = null;

const refreshSession = (session) => {
  pendingRefresh ??= fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  })
    .then(async (response) => {
      if (!response.ok) throw new ApiError('Session expired.', response.status, 'INVALID_TOKEN');
      const { session: tokens } = await response.json();
      const refreshed = { ...session, ...tokens };
      sessionStore.set(refreshed);
      return refreshed;
    })
    .finally(() => {
      pendingRefresh = null;
    });

  return pendingRefresh;
};

const getAccessToken = async () => {
  const session = sessionStore.get();
  if (!session?.access_token) return null;

  const expiresSoon = session.expires_at && session.expires_at * 1000 - REFRESH_MARGIN_MS < Date.now();
  if (!expiresSoon) return session.access_token;

  try {
    return (await refreshSession(session)).access_token;
  } catch {
    expireSession();
    return null;
  }
};

/**
 * Calls the API and returns the parsed JSON body.
 * Throws an ApiError with a user-friendly message when the request fails.
 */
export async function request(path, { method = 'GET', body, query, auth = true, signal } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, 'NETWORK_ERROR');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // A non-JSON 5xx means the dev proxy could not reach the backend.
    if (!data && response.status >= 500) throw new ApiError(NETWORK_ERROR_MESSAGE, response.status, 'NETWORK_ERROR');
    if (response.status === 401 && headers.Authorization) expireSession();
    throw new ApiError(data?.error || `Request failed (${response.status}).`, response.status, data?.code);
  }

  return data;
}
