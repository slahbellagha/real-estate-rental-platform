import { db } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';
import { toPropertyDto, toUserDto } from '../utils/mappers.js';
import { assertUuid } from '../utils/validation.js';
import { PROPERTY_STATUSES, findPropertyById } from './BienImmobilier.js';
import { listReservations } from './Reservation.js';

const countRows = async (table, applyFilter = (query) => query) => {
  const { count, error } = await applyFilter(db.from(table).select('*', { count: 'exact', head: true }));
  if (error) throw error;
  return count ?? 0;
};

export const getStats = async () => {
  const [pending, approved, declined, reservations, users] = await Promise.all([
    ...PROPERTY_STATUSES.map((status) => countRows('properties', (query) => query.eq('status', status))),
    countRows('reservations'),
    countRows('utilisateur'),
  ]);

  return { pending, approved, declined, reservations, users };
};

export const listUsers = async () => {
  const { data, error } = await db
    .from('utilisateur')
    .select('uuid, nom, email, type, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toUserDto);
};

/** Deletes the auth account; the profile, listings and bookings cascade in the database. */
export const deleteUser = async (adminId, userId) => {
  assertUuid(userId, 'User');
  if (userId === adminId) throw new HttpError(400, 'You cannot delete your own account.');

  const { error } = await db.auth.admin.deleteUser(userId);
  if (error && error.status !== 404) throw error;

  // Covers profiles whose auth account was already removed.
  const { error: profileError } = await db.from('utilisateur').delete().eq('uuid', userId);
  if (profileError) throw profileError;
};

export const listProperties = async (status) => {
  let query = db
    .from('properties')
    .select('*, utilisateur(nom, email)')
    .order('created_at', { ascending: false });

  if (PROPERTY_STATUSES.includes(status)) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(toPropertyDto);
};

export const setPropertyStatus = async (propertyId, status) => {
  if (!PROPERTY_STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of: ${PROPERTY_STATUSES.join(', ')}.`);
  }

  const property = await findPropertyById(assertUuid(propertyId, 'Property'));
  const { data, error } = await db
    .from('properties')
    .update({ status })
    .eq('id', property.id)
    .select()
    .single();

  if (error) throw error;
  return toPropertyDto(data);
};

export const listAllReservations = () => listReservations();

/** Platform-wide payment overview: every non-cancelled reservation. */
export const consulterPaiements = async () => {
  const reservations = await listReservations();
  return reservations.filter((reservation) => reservation.status !== 'cancelled');
};
