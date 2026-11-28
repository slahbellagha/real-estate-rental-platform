import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, House, LayoutGrid, MapPin, Search, SearchX, Sun } from 'lucide-react';
import { propertiesApi } from '../api/endpoints.js';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import { BUDGET_STEP, MAX_BUDGET } from '../constants.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatPrice } from '../utils/format.js';

const CATEGORIES = [
  { type: 'all', label: 'All properties', description: 'Everything available', icon: LayoutGrid },
  { type: 'residential', label: 'Homes & apartments', description: 'Villas, flats, studios', icon: House },
  { type: 'commercial', label: 'Offices & shops', description: 'Retail and workspaces', icon: Briefcase },
];

const POPULAR_CITIES = ['Tunis', 'La Marsa', 'Sousse', 'Hammamet', 'Djerba'];

const SEASONAL_TIPS = [
  { months: [5, 6, 7], text: 'Summer is here — coastal villas in Hammamet and Djerba are in high demand.', city: 'Hammamet' },
  { months: [8, 9, 10], text: 'Back-to-school season — the best time to secure a long-term apartment in Tunis.', city: 'Tunis' },
  { months: [11, 0, 1, 2, 3, 4], text: 'Low season — great prices on apartments along the Sousse coast.', city: 'Sousse' },
];

const readFilters = (params) => ({
  location: params.get('location') ?? '',
  type: ['residential', 'commercial'].includes(params.get('type')) ? params.get('type') : 'all',
  rooms: ['1', '2', '3', '4'].includes(params.get('rooms')) ? params.get('rooms') : 'all',
  maxPrice: Math.min(Number(params.get('maxPrice')) || MAX_BUDGET, MAX_BUDGET),
});

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const seasonalTip = SEASONAL_TIPS.find(({ months }) => months.includes(new Date().getMonth()));

  // Filters live in the URL so searches can be shared and set by the chat assistant.
  const setFilter = useCallback(
    (name, value, defaultValue) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === defaultValue || value === '') next.delete(name);
          else next.set(name, String(value));
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // The text and slider inputs keep a local draft and update the URL once the user pauses.
  // Commits are scheduled from input events only, so changes made elsewhere (chat assistant,
  // reset button) are never overwritten by a stale draft.
  const [locationDraft, setLocationDraft] = useState(filters.location);
  const [budgetDraft, setBudgetDraft] = useState(filters.maxPrice);
  const commitTimers = useRef({});
  const latestSetFilter = useRef(setFilter);

  useLayoutEffect(() => {
    latestSetFilter.current = setFilter;
  });

  useEffect(() => {
    const timers = commitTimers.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  const scheduleFilter = (name, value, defaultValue, delay) => {
    clearTimeout(commitTimers.current[name]);
    commitTimers.current[name] = setTimeout(() => latestSetFilter.current(name, value, defaultValue), delay);
  };

  const handleLocationChange = (value) => {
    setLocationDraft(value);
    scheduleFilter('location', value.trim(), '', 350);
  };

  const handleBudgetChange = (value) => {
    setBudgetDraft(value);
    scheduleFilter('maxPrice', value, MAX_BUDGET, 250);
  };

  const applyLocation = (city) => {
    clearTimeout(commitTimers.current.location);
    setLocationDraft(city);
    setFilter('location', city, '');
  };

  // Reflect changes made elsewhere (chat assistant, reset button) in the inputs.
  useEffect(() => {
    setLocationDraft((draft) => (draft.trim() === filters.location ? draft : filters.location));
  }, [filters.location]);
  useEffect(() => setBudgetDraft(filters.maxPrice), [filters.maxPrice]);

  const queryKey = params.toString();
  const { data: properties, error, loading } = useAsync(
    () =>
      propertiesApi.search({
        location: filters.location,
        type: filters.type === 'all' ? undefined : filters.type,
        rooms: filters.rooms === 'all' ? undefined : filters.rooms,
        maxPrice: filters.maxPrice < MAX_BUDGET ? filters.maxPrice : undefined,
      }),
    [queryKey],
  );

  const hasFilters = queryKey !== '';
  const resetFilters = () => {
    Object.values(commitTimers.current).forEach(clearTimeout);
    setParams({}, { replace: true });
  };

  return (
    <>
      <section className="hero">
        <h1>
          Find your next <span className="accent">place</span> in Tunisia.
        </h1>
        <p>Search verified homes, holiday rentals and commercial spaces — and book them in a few clicks.</p>
      </section>

      <section className="search-panel" aria-label="Search filters">
        <div className="search-panel__grid">
          <label className="input-icon">
            <Search size={18} aria-hidden="true" />
            <input
              className="input"
              type="search"
              placeholder="Where to? (Tunis, Sousse, Lac…)"
              value={locationDraft}
              onChange={(event) => handleLocationChange(event.target.value)}
              aria-label="Location"
            />
          </label>

          <select
            className="select"
            value={filters.type}
            onChange={(event) => setFilter('type', event.target.value, 'all')}
            aria-label="Property type"
          >
            <option value="all">All property types</option>
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>

          <select
            className="select"
            value={filters.rooms}
            onChange={(event) => setFilter('rooms', event.target.value, 'all')}
            aria-label="Bedrooms"
          >
            <option value="all">Any bedrooms</option>
            <option value="1">1 bedroom</option>
            <option value="2">2 bedrooms</option>
            <option value="3">3 bedrooms</option>
            <option value="4">4+ bedrooms</option>
          </select>

          <div className="range-field">
            <input
              type="range"
              min={BUDGET_STEP}
              max={MAX_BUDGET}
              step={BUDGET_STEP}
              value={budgetDraft}
              onChange={(event) => handleBudgetChange(Number(event.target.value))}
              aria-label="Maximum monthly budget"
            />
            <span>{budgetDraft >= MAX_BUDGET ? 'Any budget' : `Up to ${formatPrice(budgetDraft)} / month`}</span>
          </div>
        </div>

        <div className="search-panel__cities">
          <span>Popular:</span>
          {POPULAR_CITIES.map((city) => (
            <button
              key={city}
              type="button"
              className={`pill${filters.location === city ? ' active' : ''}`}
              onClick={() => applyLocation(city)}
            >
              <MapPin size={13} />
              {city}
            </button>
          ))}
        </div>
      </section>

      <section className="category-grid" aria-label="Categories">
        {CATEGORIES.map(({ type, label, description, icon: Icon }) => (
          <button
            key={type}
            type="button"
            className={`category-card${filters.type === type ? ' active' : ''}`}
            onClick={() => setFilter('type', type, 'all')}
          >
            <span className="category-card__icon">
              <Icon size={20} />
            </span>
            <span>
              <strong>{label}</strong>
              <small>{description}</small>
            </span>
          </button>
        ))}
      </section>

      {seasonalTip && (
        <button type="button" className="insight-banner" onClick={() => applyLocation(seasonalTip.city)}>
          <Sun size={18} />
          <span>
            <strong>Seasonal pick:</strong> {seasonalTip.text}
          </span>
        </button>
      )}

      <div className="section-heading">
        <h2>{hasFilters ? 'Search results' : 'Recommended for you'}</h2>
        <div className="section-heading__meta">
          {properties && <span className="muted">{properties.length} found</span>}
          {hasFilters && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>
      </div>

      {error && <Alert>{error.message}</Alert>}
      {loading && !properties && <Loader label="Finding properties…" />}

      {properties?.length === 0 && (
        <EmptyState icon={SearchX} title="No properties match your search">
          Try another city, a higher budget or fewer bedrooms.
        </EmptyState>
      )}

      {properties?.length > 0 && (
        <div className={`property-grid${loading ? ' is-refreshing' : ''}`}>
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </>
  );
}
