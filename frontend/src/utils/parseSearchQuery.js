// Turns a free-text message ("villa in Hammamet, 3 bedrooms, under 3000 TND")
// into the filters used by the property search.

const CITIES = [
  'sidi bou said', 'la marsa', 'berges du lac', 'tunis', 'sousse', 'hammamet', 'djerba', 'gammarth',
  'lac', 'monastir', 'nabeul', 'sfax', 'bizerte', 'mahdia', 'ariana', 'carthage', 'kairouan', 'tozeur',
];

const COMMERCIAL_PATTERN = /\b(offices?|bureaux?|shops?|stores?|boutiques?|commerc\w*|retail|warehouses?)\b/;
const RESIDENTIAL_PATTERN = /\b(apartments?|appartements?|flats?|villas?|houses?|maisons?|homes?|studios?|duplex|residential)\b/;
const TUNISIAN_ROOMS_PATTERN = /\bs\s*\+\s*(\d)\b/; // "S+2" = two bedrooms
const ROOMS_PATTERN = /(\d+)\s*(?:bed(?:room)?s?|rooms?|chambres?|pi[eè]ces?)\b/;
const BUDGET_PATTERN = /(?:under|below|max(?:imum)?|less than|up to|moins de|budget(?: of)?|<)\s*(\d[\d\s.,]*)\s*(k\b)?/;
const PRICE_PATTERN = /(\d[\d\s.,]*)\s*(k\b)?\s*(?:tnd|dt|dinars?)\b/;

const toTitleCase = (text) => text.replace(/\b\w/g, (char) => char.toUpperCase());

const parseAmount = ([, digits, thousands]) => {
  const amount = Number.parseFloat(digits.replace(/[\s,]/g, ''));
  return Math.round(thousands ? amount * 1000 : amount);
};

export function parseSearchQuery(message) {
  const text = message.toLowerCase();
  const filters = {};

  const city = CITIES.find((name) => new RegExp(`\\b${name}\\b`).test(text));
  if (city) filters.location = toTitleCase(city);

  if (COMMERCIAL_PATTERN.test(text)) filters.type = 'commercial';
  else if (RESIDENTIAL_PATTERN.test(text)) filters.type = 'residential';

  const rooms = text.match(TUNISIAN_ROOMS_PATTERN) ?? text.match(ROOMS_PATTERN);
  if (rooms) filters.rooms = String(Math.min(Number(rooms[1]), 4));

  const budget = text.match(BUDGET_PATTERN) ?? text.match(PRICE_PATTERN);
  if (budget) {
    const amount = parseAmount(budget);
    if (amount > 0) filters.maxPrice = String(amount);
  }

  return filters;
}

/** Human-readable summary of parsed filters, e.g. "residential properties in Hammamet". */
export function describeFilters({ type, location, rooms, maxPrice }) {
  const parts = [type ? `${type} properties` : 'properties'];
  if (location) parts.push(`in ${location}`);
  if (rooms) parts.push(`with ${rooms === '4' ? '4+' : rooms} bedroom${rooms === '1' ? '' : 's'}`);
  if (maxPrice) parts.push(`under ${Number(maxPrice).toLocaleString('en-US')} TND/month`);
  return parts.join(' ');
}
