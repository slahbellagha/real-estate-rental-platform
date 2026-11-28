import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleX, ClipboardList, Clock, House, Trash2, Users } from 'lucide-react';
import { adminApi, propertiesApi } from '../api/endpoints.js';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { ROLE_LABELS } from '../constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/format.js';

const STATUS_FILTERS = ['pending', 'approved', 'declined', 'all'];

function ModerationActions({ property, busy, onStatus, onDelete }) {
  return (
    <div className="moderation">
      {property.utilisateur && (
        <p className="moderation__owner">
          Owner: <strong>{property.utilisateur.nom}</strong> · {property.utilisateur.email}
        </p>
      )}
      <div className="moderation__buttons">
        {property.status !== 'approved' && (
          <button type="button" className="btn btn--success btn--sm" disabled={busy} onClick={() => onStatus('approved')}>
            <CircleCheck size={15} />
            {property.status === 'declined' ? 'Re-approve' : 'Approve'}
          </button>
        )}
        {property.status !== 'declined' && (
          <button type="button" className="btn btn--danger-outline btn--sm" disabled={busy} onClick={() => onStatus('declined')}>
            <CircleX size={15} />
            {property.status === 'approved' ? 'Revoke' : 'Decline'}
          </button>
        )}
        <button type="button" className="icon-btn icon-btn--danger" disabled={busy} onClick={onDelete} aria-label="Delete listing">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

function ListingsTab({ stats, onChanged }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const { data: properties, error, loading, reload } = useAsync(() => adminApi.properties(statusFilter), [statusFilter]);

  const run = async (property, action) => {
    setBusyId(property.id);
    setActionError('');
    try {
      await action();
      reload();
      onChanged();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (property) => {
    if (!window.confirm(`Delete "${property.title}" permanently?`)) return;
    run(property, () => propertiesApi.remove(property.id));
  };

  return (
    <>
      <div className="pill-group" role="tablist" aria-label="Filter listings">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={statusFilter === status}
            className={`pill${statusFilter === status ? ' active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status === 'all' ? 'All' : `${status.charAt(0).toUpperCase()}${status.slice(1)} (${stats?.[status] ?? 0})`}
          </button>
        ))}
      </div>

      <Alert>{actionError || error?.message}</Alert>
      {loading && !properties && <Loader label="Loading listings…" />}

      {properties?.length === 0 && (
        <EmptyState icon={House} title={statusFilter === 'pending' ? 'Nothing to review' : 'No listings here'}>
          {statusFilter === 'pending' ? 'New listings from owners will appear here for approval.' : 'Try another filter.'}
        </EmptyState>
      )}

      {properties?.length > 0 && (
        <div className="property-grid">
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              showStatus
              actions={
                <ModerationActions
                  property={property}
                  busy={busyId === property.id}
                  onStatus={(status) => run(property, () => adminApi.setPropertyStatus(property.id, status))}
                  onDelete={() => handleDelete(property)}
                />
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

function UsersTab({ onChanged }) {
  const { user: currentUser } = useAuth();
  const { data: users, error, loading, setData } = useAsync(() => adminApi.users(), []);
  const [actionError, setActionError] = useState('');

  const handleDelete = async (account) => {
    if (!window.confirm(`Delete ${account.name}'s account? Their listings and reservations will be removed too.`)) return;
    setActionError('');
    try {
      await adminApi.deleteUser(account.id);
      setData((current) => current.filter((item) => item.id !== account.id));
      onChanged();
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <>
      <Alert>{actionError || error?.message}</Alert>
      {loading && !users && <Loader label="Loading users…" />}

      {users?.length > 0 && (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.id}>
                  <td><strong>{account.name}</strong></td>
                  <td>{account.email}</td>
                  <td><span className={`badge badge--role-${account.role}`}>{ROLE_LABELS[account.role]}</span></td>
                  <td className="nowrap">{formatDate(account.created_at)}</td>
                  <td className="text-right">
                    {account.id !== currentUser.id && (
                      <button type="button" className="icon-btn icon-btn--danger" onClick={() => handleDelete(account)} aria-label={`Delete ${account.name}`}>
                        <Trash2 size={16} />
                      </button>
                    )}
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

export default function AdminConsole() {
  const [tab, setTab] = useState('listings');
  const { data: stats, reload: reloadStats } = useAsync(() => adminApi.stats(), []);

  return (
    <>
      <PageHeader title="Administration" accent="console" subtitle="Moderate listings and manage platform accounts." />

      <div className="stats-grid stats-grid--5">
        <StatCard icon={Clock} label="Pending review" value={stats?.pending ?? '—'} tone="warning" />
        <StatCard icon={CircleCheck} label="Approved" value={stats?.approved ?? '—'} tone="success" />
        <StatCard icon={CircleX} label="Declined" value={stats?.declined ?? '—'} tone="danger" />
        <Link to="/reservations" className="stat-link">
          <StatCard icon={ClipboardList} label="Reservations" value={stats?.reservations ?? '—'} tone="info" />
        </Link>
        <StatCard icon={Users} label="Users" value={stats?.users ?? '—'} />
      </div>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'listings'} className={`tab${tab === 'listings' ? ' active' : ''}`} onClick={() => setTab('listings')}>
          <House size={16} />
          Listings
        </button>
        <button type="button" role="tab" aria-selected={tab === 'users'} className={`tab${tab === 'users' ? ' active' : ''}`} onClick={() => setTab('users')}>
          <Users size={16} />
          Users
        </button>
      </div>

      {tab === 'listings' ? <ListingsTab stats={stats} onChanged={reloadStats} /> : <UsersTab onChanged={reloadStats} />}
    </>
  );
}
