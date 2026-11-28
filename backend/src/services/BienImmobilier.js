import { db } from '../config/supabase.js';
import { HttpError } from '../utils/http.js';
import { toDbPropertyType, toPropertyDto } from '../utils/mappers.js';
import { requireFields, toOptionalNumber } from '../utils/validation.js';

export const PROPERTY_TYPES = ['residential', 'commercial'];
export const PROPERTY_STATUSES = ['pending', 'approved', 'declined'];
const PRICE_FIELDS = ['price_day', 'price_week', 'price_month', 'price_longterm'];

const HIGH_DEMAND_ZONES = ['lac', 'sidi bou said', 'la marsa', 'gammarth', 'sousse', 'hammamet'];
const COASTAL_ZONES = ['sousse', 'hammamet', 'djerba', 'monastir', 'mahdia', 'nabeul', 'plage'];

/**
 * Whitelists and validates listing fields from a request body.
 * `status` and `owner_id` are deliberately not accepted: only admins moderate listings.
 */
export const parsePropertyInput = (body = {}, { partial = false } = {}) => {
  if (!partial) requireFields(body, ['title', 'type', 'location']);

  const input = {};

  for (const field of ['title', 'location']) {
    if (body[field] === undefined) continue;
    input[field] = String(body[field]).trim();
    if (!input[field]) throw new HttpError(400, `${field} cannot be empty.`);
  }

  if (body.description !== undefined) {
    input.description = String(body.description ?? '').trim() || null;
  }

  if (body.type !== undefined) {
    if (!PROPERTY_TYPES.includes(body.type)) {
      throw new HttpError(400, 'type must be "residential" or "commercial".');
    }
    input.type = toDbPropertyType(body.type);
  }

  for (const field of ['rooms', 'toilets']) {
    if (body[field] === undefined) continue;
    const value = toOptionalNumber(body[field], field);
    input[field] = value === null ? null : Math.round(value);
  }

  for (const field of PRICE_FIELDS) {
    if (body[field] !== undefined) input[field] = toOptionalNumber(body[field], field);
  }

  if (body.images !== undefined) {
    const images = Array.isArray(body.images) ? body.images : [body.images];
    input.images = images
      .map((url) => String(url ?? '').trim())
      .filter((url) => /^https?:\/\//i.test(url));
  }

  if (!partial && PRICE_FIELDS.every((field) => input[field] == null)) {
    throw new HttpError(400, 'Set at least one price (per day, week, month or long-term).');
  }

  return input;
};

/** Loads a raw property row or fails with 404. */
export const findPropertyById = async (id) => {
  const { data, error } = await db.from('properties').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Property not found.');
  return data;
};

/** Normalises any listed price to a monthly figure so listings can be compared. */
const monthlyEquivalent = (property) => {
  if (property.price_month != null) return Number(property.price_month);
  if (property.price_week != null) return Number(property.price_week) * 4.3;
  if (property.price_day != null) return Number(property.price_day) * 30;
  if (property.price_longterm != null) return Number(property.price_longterm) / 12;
  return null;
};

/** Rule-based assessment of whether a listing is a good deal. */
export const predireBonChoix = ({ location, rooms, monthlyPrice }) => {
  if (!location || !monthlyPrice) return 'Not enough information to assess this listing yet.';

  const place = location.toLowerCase();
  const isHighDemand = HIGH_DEMAND_ZONES.some((zone) => place.includes(zone));

  if (isHighDemand && monthlyPrice < 2500) return 'Excellent choice: a high-demand area at a competitive price.';
  if (rooms >= 3 && monthlyPrice < 1500) return 'Good choice: spacious and moderately priced — ideal for families.';
  if (monthlyPrice > 4000) return 'Premium choice: a high-end property for executive or luxury stays.';
  return 'Standard choice: priced in line with average market demand.';
};

/** Rule-based recommendation of the best season to rent a listing. */
export const predireBonneSaison = ({ location = '', type = 'residential' }) => {
  const place = location.toLowerCase();

  if (COASTAL_ZONES.some((zone) => place.includes(zone))) {
    return 'Summer (June – August): peak tourist season with strong holiday-rental demand.';
  }
  if (type === 'commercial') {
    return 'All year round: commercial demand is stable with little seasonal impact.';
  }
  return 'Autumn (September – November): back-to-school is peak season for residential rentals.';
};

/**
 * Public property detail. Approved listings are visible to everyone;
 * pending or declined ones only to their owner and to admins.
 */
export const consulterBien = async (id, viewer) => {
  const row = await findPropertyById(id);
  const canView = row.status === 'approved' || viewer?.role === 'admin' || viewer?.id === row.owner_id;
  if (!canView) throw new HttpError(404, 'Property not found.');

  const property = toPropertyDto(row);
  return {
    ...property,
    predictionChoix: predireBonChoix({
      location: property.location,
      rooms: property.rooms,
      monthlyPrice: monthlyEquivalent(property),
    }),
    predictionSaison: predireBonneSaison({ location: property.location, type: property.type }),
  };
};
