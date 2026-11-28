const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export const PERIOD_SUFFIX = { day: '/ night', week: '/ week', month: '/ month', longterm: '/ year' };
export const PERIOD_LABELS = { day: 'Nightly', week: 'Weekly', month: 'Monthly', longterm: 'Long-term (yearly)' };
export const PERIODS = ['day', 'week', 'month', 'longterm'];

export const formatPrice = (value) => (value == null ? '—' : `${numberFormat.format(value)} TND`);

export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : '—');

export const capitalize = (text = '') => text.charAt(0).toUpperCase() + text.slice(1);

/** The price shown on cards: monthly when available, otherwise the first period offered. */
export const getPrimaryPrice = (property) => {
  for (const period of ['month', 'day', 'week', 'longterm']) {
    const amount = property[`price_${period}`];
    if (amount != null) return { amount: Number(amount), period };
  }
  return null;
};

/** Periods a property can be booked for, i.e. those with a listed price. */
export const getAvailablePeriods = (property) =>
  PERIODS.filter((period) => property[`price_${period}`] != null);

export const todayIso = () => new Date().toISOString().slice(0, 10);
