import { db } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';
import { toPropertyDto } from '../utils/mappers.js';
import { assertUuid } from '../utils/validation.js';
import { findPropertyById, parsePropertyInput } from './BienImmobilier.js';
import {
  PAYMENT_STATUSES,
  assertDatesAvailable,
  findReservation,
  listReservations,
  updateReservation,
} from './Reservation.js';

const OWNER_RESERVATION_STATUSES = ['confirmed', 'cancelled'];

/** Loads a property the user is allowed to manage (its owner, or any admin). */
const findManagedProperty = async (user, propertyId) => {
  const property = await findPropertyById(assertUuid(propertyId, 'Property'));
  if (user.role !== 'admin' && property.owner_id !== user.id) {
    throw new HttpError(403, 'You can only manage your own listings.', 'FORBIDDEN');
  }
  return property;
};

export const mesBiens = async (ownerId) => {
  const { data, error } = await db
    .from('properties')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toPropertyDto);
};

/** New listings always start as "pending" until an administrator reviews them. */
export const publierBien = async (ownerId, body) => {
  const { data, error } = await db
    .from('properties')
    .insert({ ...parsePropertyInput(body), owner_id: ownerId, status: 'pending' })
    .select()
    .single();

  if (error) throw error;
  return toPropertyDto(data);
};

/** Edits by an owner send the listing back for review; admin edits keep its status. */
export const modifierBien = async (user, propertyId, body) => {
  const property = await findManagedProperty(user, propertyId);
  const changes = parsePropertyInput(body, { partial: true });

  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No changes were provided.');
  if (user.role !== 'admin') changes.status = 'pending';

  const { data, error } = await db
    .from('properties')
    .update(changes)
    .eq('id', property.id)
    .select()
    .single();

  if (error) throw error;
  return toPropertyDto(data);
};

export const supprimerBien = async (user, propertyId) => {
  const property = await findManagedProperty(user, propertyId);
  const { error } = await db.from('properties').delete().eq('id', property.id);
  if (error) throw error;
};

export const gererReservations = (ownerId) => listReservations({ ownerId });

/** Owner (or admin) confirms/cancels a reservation and records its payment. */
export const repondreReservation = async (user, reservationId, body = {}) => {
  const reservation = await findReservation(assertUuid(reservationId, 'Reservation'));

  if (user.role !== 'admin' && reservation.properties?.owner_id !== user.id) {
    throw new HttpError(404, 'Reservation not found.');
  }

  const changes = {};

  if (body.status !== undefined) {
    if (!OWNER_RESERVATION_STATUSES.includes(body.status)) {
      throw new HttpError(400, `status must be one of: ${OWNER_RESERVATION_STATUSES.join(', ')}.`);
    }
    changes.status = body.status;
  }

  if (body.payment_status !== undefined) {
    if (!PAYMENT_STATUSES.includes(body.payment_status)) {
      throw new HttpError(400, `payment_status must be one of: ${PAYMENT_STATUSES.join(', ')}.`);
    }
    changes.payment_status = body.payment_status;
  }

  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No changes were provided.');

  if (changes.status === 'confirmed' && reservation.status !== 'confirmed') {
    await assertDatesAvailable({
      propertyId: reservation.property_id,
      startDate: reservation.start_date,
      endDate: reservation.end_date,
      excludeId: reservation.id,
    });
  }

  return updateReservation(reservation.id, changes);
};

/** Payment overview for an owner: every non-cancelled reservation on their listings. */
export const suivrePaiements = async (ownerId) => {
  const reservations = await listReservations({ ownerId });
  return reservations.filter((reservation) => reservation.status !== 'cancelled');
};
