import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { reservationsApi } from '../api/endpoints.js';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { PERIOD_LABELS, formatDate, formatPrice } from '../utils/format.js';

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'cancelled'];

const SUBTITLES = {
  client: 'Follow your booking requests and their confirmation status.',
  owner: 'Answer booking requests on your properties and record payments.',
  admin: 'Every reservation made on the platform.',
};

function ReservationActions({ reservation, isClient, busy, onChange }) {
  const { status, payment_status: paymentStatus } = reservation;

  if (isClient) {
    if (status === 'cancelled' || paymentStatus === 'paid') return null;
    return (
      <button type="button" className="btn btn--danger-outline btn--sm" disabled={busy} onClick={() => onChange({ status: 'cancelled' })}>
        Cancel
      </button>
    );
  }

  return (
    <div className="table-actions">
      {status === 'pending' && (
        <>
          <button type="button" className="btn btn--success btn--sm" disabled={busy} onClick={() => onChange({ status: 'confirmed' })}>
            Confirm
          </button>
          <button type="button" className="btn btn--danger-outline btn--sm" disabled={busy} onClick={() => onChange({ status: 'cancelled' })}>
            Decline
          </button>
        </>
      )}
      {status === 'confirmed' && paymentStatus !== 'paid' && (
        <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => onChange({ payment_status: 'paid' })}>
          Mark as paid
        </button>
      )}
    </div>
  );
}

export default function ReservationsPage() {
  const { user } = useAuth();
  const isClient = user.role === 'client';
  const { data: reservations, error, loading, setData } = useAsync(() => reservationsApi.list(), []);

  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const updateReservation = async (reservation, changes) => {
    if (changes.status === 'cancelled' && !window.confirm('Cancel this reservation?')) return;

    setBusyId(reservation.id);
    setActionError('');
    try {
      const updated = await reservationsApi.update(reservation.id, changes);
      setData((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const visible = (reservations ?? []).filter((item) => statusFilter === 'all' || item.status === statusFilter);
  const countFor = (status) => (reservations ?? []).filter((item) => status === 'all' || item.status === status).length;

  return (
    <>
      <PageHeader title="Reservations" subtitle={SUBTITLES[user.role]} />

      <div className="pill-group" role="tablist" aria-label="Filter by status">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={statusFilter === status}
            className={`pill${statusFilter === status ? ' active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)} ({countFor(status)})
          </button>
        ))}
      </div>

      <Alert>{actionError || error?.message}</Alert>
      {loading && !reservations && <Loader label="Loading reservations…" />}

      {reservations && visible.length === 0 && (
        <EmptyState
          icon={CalendarX}
          title={statusFilter === 'all' ? 'No reservations yet' : `No ${statusFilter} reservations`}
          action={isClient && <Link to="/" className="btn btn--primary">Browse properties</Link>}
        >
          {isClient ? 'Find a property you like and request a reservation from its page.' : 'Booking requests will appear here.'}
        </EmptyState>
      )}

      {visible.length > 0 && (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Property</th>
                {!isClient && <th>Client</th>}
                <th>Period</th>
                <th>Dates</th>
                <th className="text-right">Total</th>
                <th>Status</th>
                <th>Payment</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((reservation) => (
                <tr key={reservation.id}>
                  <td>
                    <Link to={`/property/${reservation.property_id}`} className="table__link">
                      {reservation.properties?.title ?? 'Deleted property'}
                    </Link>
                    <span className="table__sub">{reservation.properties?.location}</span>
                  </td>
                  {!isClient && (
                    <td>
                      {reservation.utilisateur?.nom ?? '—'}
                      <span className="table__sub">{reservation.utilisateur?.email}</span>
                    </td>
                  )}
                  <td>{PERIOD_LABELS[reservation.duration_type] ?? reservation.duration_type}</td>
                  <td className="nowrap">
                    {formatDate(reservation.start_date)} → {formatDate(reservation.end_date)}
                  </td>
                  <td className="text-right nowrap">{formatPrice(reservation.total_price)}</td>
                  <td><StatusBadge status={reservation.status} /></td>
                  <td><StatusBadge status={reservation.payment_status} /></td>
                  <td>
                    <ReservationActions
                      reservation={reservation}
                      isClient={isClient}
                      busy={busyId === reservation.id}
                      onChange={(changes) => updateReservation(reservation, changes)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
