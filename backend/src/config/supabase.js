import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// A server never persists or refreshes sessions on a shared client.
const serverAuthOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

/**
 * Service-role client used for every database query. It bypasses Row Level Security,
 * so the API enforces authorization itself (see middleware/auth.js and the services).
 * This key must never be shipped to the browser.
 */
export const db = createClient(env.supabaseUrl, env.supabaseServiceKey, serverAuthOptions);

/**
 * Creates a short-lived anon client for a single sign-in or token refresh.
 * Signing in stores the session on the client instance, so a shared client would
 * leak one user's session into requests made on behalf of another.
 */
export const createAuthClient = () =>
  createClient(env.supabaseUrl, env.supabaseAnonKey, serverAuthOptions);
