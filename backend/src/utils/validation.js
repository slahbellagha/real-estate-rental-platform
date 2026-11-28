import { HttpError } from './http.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

/** Malformed ids can never match a row, so they are reported as "not found". */
export const assertUuid = (value, label = 'Resource') => {
  if (!UUID_PATTERN.test(String(value))) throw new HttpError(404, `${label} not found.`);
  return value;
};

export const requireFields = (body, fields) => {
  const missing = fields.filter((field) => isBlank(body?.[field]));
  if (missing.length > 0) {
    throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}.`);
  }
};

export const assertEmail = (value) => {
  if (!EMAIL_PATTERN.test(String(value))) throw new HttpError(400, 'Please enter a valid email address.');
  return String(value).trim().toLowerCase();
};

export const toOptionalNumber = (value, field) => {
  if (isBlank(value)) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new HttpError(400, `${field} must be a positive number.`);
  }
  return number;
};

export const toDate = (value, field) => {
  if (!DATE_PATTERN.test(String(value)) || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `${field} must be a valid date (YYYY-MM-DD).`);
  }
  return value;
};
