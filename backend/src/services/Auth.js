import { db, createAuthClient } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';
import { toAppRole, toDbRole } from '../utils/mappers.js';
import { assertEmail, requireFields } from '../utils/validation.js';

// Admins are promoted directly in the database — never through self-registration.
const SELF_SERVICE_ROLES = ['client', 'owner'];
const MIN_PASSWORD_LENGTH = 8;

const ROLE_LABELS = { client: 'a client', owner: 'an owner', admin: 'an administrator' };

const toSessionDto = (session) => ({
  access_token: session.access_token,
  refresh_token: session.refresh_token,
  expires_at: session.expires_at,
});

/** Returns the caller's profile row, creating it for accounts made outside this API. */
const ensureProfile = async (authUser) => {
  const { data: profile, error } = await db
    .from('utilisateur')
    .select('nom, type')
    .eq('uuid', authUser.id)
    .maybeSingle();

  if (error) throw error;
  if (profile) return profile;

  const metadata = authUser.user_metadata ?? {};
  const role = SELF_SERVICE_ROLES.includes(metadata.role) ? metadata.role : 'client';
  const newProfile = {
    uuid: authUser.id,
    nom: metadata.name || metadata.nom || authUser.email.split('@')[0],
    email: authUser.email,
    type: toDbRole(role),
  };

  const { error: insertError } = await db.from('utilisateur').insert(newProfile);
  if (insertError) throw insertError;
  return newProfile;
};

export const register = async (body) => {
  requireFields(body, ['name', 'email', 'password', 'role']);

  const name = String(body.name).trim();
  const email = assertEmail(body.email);
  const { password, role } = body;

  if (String(password).length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (!SELF_SERVICE_ROLES.includes(role)) {
    throw new HttpError(400, 'Account type must be "client" or "owner".');
  }

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, role },
  });

  if (error) {
    if (error.code === 'email_exists' || /already (been )?registered/i.test(error.message)) {
      throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_TAKEN');
    }
    if (error.status && error.status < 500) throw new HttpError(400, error.message);
    throw error;
  }

  // Upsert, not insert: a trigger on auth.users in the live database already creates a
  // default profile (email prefix as name, always "client"). Overwrite it with the
  // validated name and role so owners are not registered as clients.
  const { error: profileError } = await db
    .from('utilisateur')
    .upsert({ uuid: data.user.id, nom: name, email, type: toDbRole(role) }, { onConflict: 'uuid' });

  if (profileError) {
    // Roll back so the email is not left registered without a profile.
    await db.auth.admin.deleteUser(data.user.id);
    throw profileError;
  }

  return { id: data.user.id, name, email, role };
};

export const login = async (body) => {
  requireFields(body, ['email', 'password']);
  const email = assertEmail(body.email);

  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email,
    password: body.password,
  });

  if (error || !data?.user || !data?.session) {
    throw new HttpError(401, 'Incorrect email or password.', 'INVALID_CREDENTIALS');
  }

  const profile = await ensureProfile(data.user);
  const user = { id: data.user.id, email: data.user.email, name: profile.nom, role: toAppRole(profile.type) };

  // The sign-in form asks which portal the user is entering; admins may use either.
  const selectedRole = body.role;
  if (selectedRole && user.role !== 'admin' && selectedRole !== user.role) {
    await db.auth.admin.signOut(data.session.access_token, 'local').catch(() => {});
    throw new HttpError(
      403,
      `This account is registered as ${ROLE_LABELS[user.role]}. Select "${user.role === 'owner' ? 'Owner' : 'Client'}" to sign in.`,
      'ROLE_MISMATCH',
    );
  }

  return { user, session: toSessionDto(data.session) };
};

export const refreshSession = async (body) => {
  requireFields(body, ['refresh_token']);

  const { data, error } = await createAuthClient().auth.refreshSession({
    refresh_token: body.refresh_token,
  });

  if (error || !data?.session) {
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'INVALID_TOKEN');
  }
  return toSessionDto(data.session);
};

/** Revokes only the current session, so the user stays signed in on other devices. */
export const logout = async (accessToken) => {
  if (!accessToken) return;
  await db.auth.admin.signOut(accessToken, 'local');
};
