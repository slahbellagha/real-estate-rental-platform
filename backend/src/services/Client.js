import { db } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';
import { toDbPropertyType, toPropertyDto } from '../utils/mappers.js';
import { assertUuid, requireFields, toDate } from '../utils/validation.js';
import { PROPERTY_TYPES, findPropertyById } from './BienImmobilier.js';
import {
  DURATION_TYPES,
  assertDatesAvailable,
  calculerMontant,
  createReservation,
  findReservation,
  listReservations,
  updateReservation,
} from './Reservation.js';

const SEARCH_LIMIT = 60;

// Escape LIKE wildcards so user input is matched literally.
const escapeLikePattern = (value) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

/** Searches approved listings. Every filter is optional. */
export const rechercherBien = async ({ type, maxPrice, location, rooms } = {}) => {
  let query = db.from('properties').select('*').eq('status', 'approved');

  if (PROPERTY_TYPES.includes(type)) {
    query = query.eq('type', toDbPropertyType(type));
  }

  const budget = Number(maxPrice);
  if (Number.isFinite(budget) && budget > 0) {
    // Listings without a monthly price (e.g. holiday rentals) are not excluded by the budget.
    query = query.or(`price_month.lte.${budget},price_month.is.null`);
  }

  const place = typeof location === 'string' ? location.trim() : '';
  if (place) {
    query = query.ilike('location', `%${escapeLikePattern(place)}%`);
  }

  const bedrooms = Number.parseInt(rooms, 10);
  if (bedrooms >= 4) query = query.gte('rooms', 4);
  else if (bedrooms > 0) query = query.eq('rooms', bedrooms);

  const { data, error } = await query.order('created_at', { ascending: false }).limit(SEARCH_LIMIT);
  if (error) throw error;
  return (data ?? []).map(toPropertyDto);
};

/** Books an approved property. The price is always computed server-side. */
export const reserver = async (clientId, body) => {
  requireFields(body, ['property_id', 'duration_type', 'start_date', 'end_date']);

  const propertyId = assertUuid(body.property_id, 'Property');
  const startDate = toDate(body.start_date, 'start_date');
  const endDate = toDate(body.end_date, 'end_date');

  if (!DURATION_TYPES.includes(body.duration_type)) {
    throw new HttpError(400, `duration_type must be one of: ${DURATION_TYPES.join(', ')}.`);
  }
  if (startDate < new Date().toISOString().slice(0, 10)) {
    throw new HttpError(400, 'The start date cannot be in the past.');
  }

  const property = await findPropertyById(propertyId);
  if (property.status !== 'approved') {
    throw new HttpError(400, 'This property is not open for reservations.');
  }
  if (property.owner_id === clientId) {
    throw new HttpError(400, 'You cannot reserve your own property.');
  }

  const totalPrice = calculerMontant(property, body.duration_type, startDate, endDate);
  await assertDatesAvailable({ propertyId, startDate, endDate });

  return createReservation({
    client_id: clientId,
    property_id: propertyId,
    duration_type: body.duration_type,
    start_date: startDate,
    end_date: endDate,
    total_price: totalPrice,
    status: 'pending',
    payment_status: 'unpaid',
  });
};

export const mesReservations = (clientId) => listReservations({ clientId });

/** Lets a client cancel one of their own unpaid reservations. */
export const annulerReservation = async (clientId, reservationId) => {
  const reservation = await findReservation(assertUuid(reservationId, 'Reservation'));

  if (reservation.client_id !== clientId) throw new HttpError(404, 'Reservation not found.');
  if (reservation.status === 'cancelled') throw new HttpError(400, 'This reservation is already cancelled.');
  if (reservation.payment_status === 'paid') {
    throw new HttpError(400, 'Paid reservations can only be cancelled by the property owner.');
  }

  return updateReservation(reservation.id, { status: 'cancelled' });
};
