import { useState } from 'react';
import { Link } from 'react-router-dom';
import { reservationsApi } from '../api/endpoints.js';
import { PERIOD_LABELS, formatPrice, getAvailablePeriods, todayIso } from '../utils/format.js';
import Alert from './Alert.jsx';

// Mirrors the server-side pricing in backend/src/services/Reservation.js.
const PERIOD_DAYS = { day: 1, week: 7, month: 30, longterm: 365 };
const UNIT_NAMES = { day: 'night', week: 'week', month: 'month', longterm: 'year' };
const MS_PER_DAY = 86_400_000;

const estimate = (property, period, startDate, endDate) => {
  if (!startDate || !endDate) return null;
  const days = Math.round((Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY);
  if (days < 1) return null;

  const units = Math.ceil(days / PERIOD_DAYS[period]);
  const unitPrice = Number(property[`price_${period}`]);
  return { units, unitPrice, total: units * unitPrice };
};

export default function ReservationForm({ property }) {
  const periods = getAvailablePeriods(property);
  const [period, setPeriod] = useState(periods[0]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reservation, setReservation] = useState(null);

  if (periods.length === 0) {
    return <p className="muted">The owner has not published prices for this property yet.</p>;
  }

  if (reservation) {
    return (
      <Alert variant="success">
        Request sent for {formatPrice(reservation.total_price)}. The owner will confirm it shortly —{' '}
        <Link to="/reservations">view my reservations</Link>.
      </Alert>
    );
  }

  const quote = estimate(property, period, startDate, endDate);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!quote) {
      setError('Choose a start date and an end date after it.');
      return;
    }

    setSubmitting(true);
    try {
      setReservation(
        await reservationsApi.create({
          property_id: property.id,
          duration_type: period,
          start_date: startDate,
          end_date: endDate,
        }),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <Alert>{error}</Alert>

      <div className="field">
        <label htmlFor="reservation-period">Rental period</label>
        <select id="reservation-period" className="select" value={period} onChange={(event) => setPeriod(event.target.value)}>
          {periods.map((option) => (
            <option key={option} value={option}>
              {PERIOD_LABELS[option]} — {formatPrice(property[`price_${option}`])}
            </option>
          ))}
        </select>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="reservation-start">Start date</label>
          <input
            id="reservation-start"
            className="input"
            type="date"
            min={todayIso()}
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="reservation-end">End date</label>
          <input
            id="reservation-end"
            className="input"
            type="date"
            min={startDate || todayIso()}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
        </div>
      </div>

      {quote && (
        <div className="quote">
          <span>
            {quote.units} {UNIT_NAMES[period]}
            {quote.units === 1 ? '' : 's'} × {formatPrice(quote.unitPrice)}
          </span>
          <strong>{formatPrice(quote.total)}</strong>
        </div>
      )}

      <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
        {submitting ? 'Sending request…' : 'Request reservation'}
      </button>
    </form>
  );
}
