import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CircleCheck, Clock, House, Pencil, Plus, Trash2 } from 'lucide-react';
import { ownerApi, propertiesApi, reservationsApi } from '../api/endpoints.js';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import PropertyForm from '../components/PropertyForm.jsx';
import StatCard from '../components/StatCard.jsx';
import { useAsync } from '../hooks/useAsync.js';

export default function OwnerDashboard() {
  const listings = useAsync(() => ownerApi.properties(), []);
  const bookings = useAsync(() => reservationsApi.list(), []);

  // null = closed, {} = new listing, otherwise the listing being edited.
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const properties = listings.data ?? [];
  const countByStatus = (status) => properties.filter((property) => property.status === status).length;
  const pendingRequests = (bookings.data ?? []).filter((booking) => booking.status === 'pending').length;

  const handleSave = async (values) => {
    if (editing.id) {
      await propertiesApi.update(editing.id, values);
      setNotice('Changes saved. The listing is back under review and will be visible again once approved.');
    } else {
      await propertiesApi.create(values);
      setNotice('Listing submitted! It will be published as soon as an administrator approves it.');
    }
    setEditing(null);
    listings.reload();
  };

  const handleDelete = async (property) => {
    if (!window.confirm(`Delete "${property.title}"? This cannot be undone.`)) return;
    setActionError('');
    try {
      await propertiesApi.remove(property.id);
      listings.setData((current) => current.filter((item) => item.id !== property.id));
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <>
      <PageHeader
        title="My"
        accent="listings"
        subtitle="Publish properties, keep them up to date and follow their review status."
        actions={
          <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
            <Plus size={18} />
            New listing
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard icon={House} label="Total listings" value={properties.length} />
        <StatCard icon={CircleCheck} label="Published" value={countByStatus('approved')} tone="success" />
        <StatCard icon={Clock} label="Awaiting review" value={countByStatus('pending')} tone="warning" />
        <StatCard icon={CalendarClock} label="Booking requests" value={pendingRequests} tone="info" />
      </div>

      {pendingRequests > 0 && (
        <Alert variant="info">
          You have {pendingRequests} booking request{pendingRequests === 1 ? '' : 's'} to answer —{' '}
          <Link to="/reservations">review them</Link>.
        </Alert>
      )}
      <Alert variant="success">{notice}</Alert>
      <Alert>{actionError || listings.error?.message}</Alert>

      {listings.loading && !listings.data && <Loader label="Loading your listings…" />}

      {listings.data?.length === 0 && (
        <EmptyState
          icon={House}
          title="You have not published any property yet"
          action={
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <Plus size={18} />
              Create my first listing
            </button>
          }
        >
          Listings are reviewed by our team before they appear in search results.
        </EmptyState>
      )}

      {properties.length > 0 && (
        <div className="property-grid">
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              showStatus
              actions={
                <>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(property)}>
                    <Pencil size={15} />
                    Edit
                  </button>
                  <button type="button" className="btn btn--danger-outline btn--sm" onClick={() => handleDelete(property)}>
                    <Trash2 size={15} />
                    Delete
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Edit listing' : 'New listing'} onClose={() => setEditing(null)} wide>
          <PropertyForm
            property={editing}
            submitLabel={editing.id ? 'Save changes' : 'Submit for review'}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </>
  );
}
