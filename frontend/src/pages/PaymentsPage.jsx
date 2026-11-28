import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Hourglass, Wallet, WalletCards } from 'lucide-react';
import { adminApi, ownerApi, reservationsApi } from '../api/endpoints.js';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate, formatPrice } from '../utils/format.js';

const loadPayments = async (role) => {
  if (role === 'owner') return ownerApi.payments();
  if (role === 'admin') return adminApi.payments();
  const reservations = await reservationsApi.list();
  return reservations.filter((reservation) => reservation.status !== 'cancelled');
};

const COPY = {
  client: {
    subtitle: 'What you owe and what you have already paid for your stays.',
    total: 'Total booked',
    paid: 'Paid',
    due: 'Left to pay',
  },
  owner: {
    subtitle: 'Revenue from reservations on your properties.',
    total: 'Expected revenue',
    paid: 'Collected',
    due: 'Outstanding',
  },
  admin: {
    subtitle: 'Payment status of every active reservation on the platform.',
    total: 'Total volume',
    paid: 'Collected',
    due: 'Outstanding',
  },
};

const sum = (items) => items.reduce((total, item) => total + Number(item.total_price ?? 0), 0);

export default function PaymentsPage() {
  const { user } = useAuth();
  const copy = COPY[user.role];
  const canRecordPayments = user.role !== 'client';

  const { data: payments, error, loading, setData } = useAsync(() => loadPayments(user.role), [user.role]);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const items = payments ?? [];
  const paid = items.filter((item) => item.payment_status === 'paid');

  const setPaymentStatus = async (reservation, paymentStatus) => {
    setBusyId(reservation.id);
    setActionError('');
    try {
      const updated = await reservationsApi.update(reservation.id, { payment_status: paymentStatus });
      setData((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader title="Payments" subtitle={copy.subtitle} />

      <div className="stats-grid stats-grid--3">
        <StatCard icon={Wallet} label={copy.total} value={formatPrice(sum(items))} />
        <StatCard icon={CircleCheck} label={copy.paid} value={formatPrice(sum(paid))} tone="success" />
        <StatCard
          icon={Hourglass}
          label={copy.due}
          value={formatPrice(sum(items) - sum(paid))}
          tone="warning"
        />
      </div>

      <Alert>{actionError || error?.message}</Alert>
      {loading && !payments && <Loader label="Loading payments…" />}

      {payments?.length === 0 && (
        <EmptyState icon={WalletCards} title="No payments to show">
          Payments appear here once a reservation has been made.
        </EmptyState>
      )}

      {items.length > 0 && (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Property</th>
                {canRecordPayments && <th>Client</th>}
                <th>Stay</th>
                <th>Reservation</th>
                <th className="text-right">Amount</th>
                <th>Payment</th>
                {canRecordPayments && <th aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/property/${item.property_id}`} className="table__link">
                      {item.properties?.title ?? 'Deleted property'}
                    </Link>
                  </td>
                  {canRecordPayments && (
                    <td>
                      {item.utilisateur?.nom ?? '—'}
                      <span className="table__sub">{item.utilisateur?.email}</span>
                    </td>
                  )}
                  <td className="nowrap">
                    {formatDate(item.start_date)} → {formatDate(item.end_date)}
                  </td>
                  <td><StatusBadge status={item.status} /></td>
                  <td className="text-right nowrap"><strong>{formatPrice(item.total_price)}</strong></td>
                  <td><StatusBadge status={item.payment_status} /></td>
                  {canRecordPayments && (
                    <td>
                      {item.payment_status === 'paid' ? (
                        <button type="button" className="btn btn--ghost btn--sm" disabled={busyId === item.id} onClick={() => setPaymentStatus(item, 'unpaid')}>
                          Undo
                        </button>
                      ) : (
                        <button type="button" className="btn btn--outline btn--sm" disabled={busyId === item.id} onClick={() => setPaymentStatus(item, 'paid')}>
                          Mark as paid
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
