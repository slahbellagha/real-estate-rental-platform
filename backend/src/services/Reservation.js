import { db } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';

const RESERVATION_SELECT = '*, properties(id, title, location, images, owner_id), utilisateur(nom, email)';
// `!inner` turns the embed into a join so reservations can be filtered by the property's owner.
const OWNER_RESERVATION_SELECT = '*, properties!inner(id, title, location, images, owner_id), utilisateur(nom, email)';

export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'];

// Days covered by one billing unit of each rental period (long-term leases are billed yearly).
const PERIOD_DAYS = { day: 1, week: 7, month: 30, longterm: 365 };
export const DURATION_TYPES = Object.keys(PERIOD_DAYS);

const MS_PER_DAY = 86_400_000;

/** Total price of a stay: the number of started billing periods × the listed unit price. */
export const calculerMontant = (property, durationType, startDate, endDate) => {
  const unitPrice = property[`price_${durationType}`];
  if (unitPrice == null) {
    throw new HttpError(400, 'This property does not offer that rental period.');
  }

  const days = Math.round((Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY);
  if (days < 1) throw new HttpError(400, 'The end date must be after the start date.');

  return Math.ceil(days / PERIOD_DAYS[durationType]) * Number(unitPrice);
};

export const findReservation = async (id) => {
  const { data, error } = await db.from('reservations').select(RESERVATION_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Reservation not found.');
  return data;
};

/** Lists reservations, optionally scoped to one client or to one owner's properties. */
export const listReservations = async ({ clientId, ownerId } = {}) => {
  let query = db.from('reservations').select(ownerId ? OWNER_RESERVATION_SELECT : RESERVATION_SELECT);
  if (clientId) query = query.eq('client_id', clientId);
  if (ownerId) query = query.eq('properties.owner_id', ownerId);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

/** Rejects a date range that overlaps a confirmed reservation of the same property. */
export const assertDatesAvailable = async ({ propertyId, startDate, endDate, excludeId }) => {
  let query = db
    .from('reservations')
    .select('id', { count: 'exact', head: true })
    .eq('property_id', propertyId)
    .eq('status', 'confirmed')
    .lt('start_date', endDate)
    .gt('end_date', startDate);

  if (excludeId) query = query.neq('id', excludeId);

  const { count, error } = await query;
  if (error) throw error;
  if (count > 0) {
    throw new HttpError(409, 'These dates overlap an existing confirmed reservation.', 'DATES_UNAVAILABLE');
  }
};

export const createReservation = async (values) => {
  const { data, error } = await db.from('reservations').insert(values).select(RESERVATION_SELECT).single();
  if (error) throw error;
  return data;
};

export const updateReservation = async (id, changes) => {
  const { data, error } = await db
    .from('reservations')
    .update(changes)
    .eq('id', id)
    .select(RESERVATION_SELECT)
    .single();

  if (error) throw error;
  return data;
};
