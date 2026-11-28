import { db } from '../config/supabase.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { toAppRole } from '../utils/mappers.js';

export const readBearerToken = (req) => req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;

/**
 * Validates a Supabase access token and loads the caller's profile.
 * The role always comes from the `utilisateur` table — never from user_metadata,
 * which users can edit themselves.
 */
const resolveUser = async (token) => {
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;

  const { data: profile, error: profileError } = await db
    .from('utilisateur')
    .select('nom, type')
    .eq('uuid', data.user.id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  return {
    id: data.user.id,
    email: data.user.email,
    name: profile.nom,
    role: toAppRole(profile.type),
  };
};

/** Rejects the request unless it carries a valid access token. */
export const authenticate = asyncHandler(async (req, res, next) => {
  const token = readBearerToken(req);
  if (!token) throw new HttpError(401, 'Please sign in to continue.', 'AUTH_REQUIRED');

  const user = await resolveUser(token);
  if (!user) throw new HttpError(401, 'Your session has expired. Please sign in again.', 'INVALID_TOKEN');

  req.user = user;
  req.token = token;
  next();
});

/** Attaches `req.user` when a valid token is present, but lets anonymous requests through. */
export const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const token = readBearerToken(req);
  req.user = token ? await resolveUser(token) : null;
  next();
});

/** Restricts a route to the given roles. Must run after `authenticate`. */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return next(new HttpError(403, 'You do not have permission to perform this action.', 'FORBIDDEN'));
  }
  next();
};
