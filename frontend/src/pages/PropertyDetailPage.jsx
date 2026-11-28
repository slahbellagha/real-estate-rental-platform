import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Bath, BedDouble, Box, CalendarRange, Lightbulb, MapPin, SearchX, Tag } from 'lucide-react';
import { propertiesApi } from '../api/endpoints.js';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import ReservationForm from '../components/ReservationForm.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { FALLBACK_PROPERTY_IMAGE, PROPERTY_TYPE_LABELS } from '../constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { PERIODS, PERIOD_LABELS, formatPrice } from '../utils/format.js';

function BookingPanel({ property }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <>
        <p className="muted">Sign in with a client account to request a reservation.</p>
        <Link to="/login" state={{ from: location.pathname }} className="btn btn--primary btn--block">
          Sign in to reserve
        </Link>
      </>
    );
  }
  if (user.role !== 'client') {
    return <p className="muted">Reservations are made from client accounts.</p>;
  }
  if (property.status !== 'approved') {
    return <p className="muted">This listing is awaiting approval and cannot be booked yet.</p>;
  }
  return <ReservationForm property={property} />;
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { data: property, error, loading } = useAsync(() => propertiesApi.get(id), [id]);
  const [activeImage, setActiveImage] = useState(0);

  if (loading && !property) return <Loader label="Loading property…" />;

  if (error) {
    return (
      <EmptyState
        icon={SearchX}
        title="This property is not available"
        action={<Link to="/" className="btn btn--primary">Back to search</Link>}
      >
        {error.message}
      </EmptyState>
    );
  }

  const images = property.images?.length ? property.images : [FALLBACK_PROPERTY_IMAGE];
  const prices = PERIODS.filter((period) => property[`price_${period}`] != null);

  return (
    <div className="detail">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} />
        Back to search
      </Link>

      <header className="detail__header">
        <div>
          <div className="detail__badges">
            <span className="badge badge--neutral">{PROPERTY_TYPE_LABELS[property.type] ?? property.type}</span>
            {property.status !== 'approved' && <StatusBadge status={property.status} />}
          </div>
          <h1>{property.title}</h1>
          <p className="detail__location">
            <MapPin size={16} />
            {property.location}
          </p>
        </div>
      </header>

      <div className="gallery">
        <img className="gallery__main" src={images[activeImage] ?? images[0]} alt={property.title} />
        {images.length > 1 && (
          <div className="gallery__thumbs">
            {images.map((image, index) => (
              <button
                key={image}
                type="button"
                className={`gallery__thumb${index === activeImage ? ' active' : ''}`}
                onClick={() => setActiveImage(index)}
                aria-label={`Show photo ${index + 1}`}
              >
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="detail__grid">
        <div className="detail__main">
          <section className="card">
            <h2>About this property</h2>
            <div className="feature-list">
              {property.rooms != null && (
                <span><BedDouble size={18} /> {property.rooms} bedrooms</span>
              )}
              {property.toilets != null && (
                <span><Bath size={18} /> {property.toilets} bathrooms</span>
              )}
              <span><Tag size={18} /> {PROPERTY_TYPE_LABELS[property.type] ?? property.type}</span>
            </div>
            <p className="detail__description">
              {property.description || 'The owner has not added a description yet.'}
            </p>
          </section>

          {(property.predictionChoix || property.predictionSaison) && (
            <section className="card">
              <h2>Market insights</h2>
              <div className="insight-list">
                {property.predictionChoix && (
                  <div className="insight">
                    <Lightbulb size={20} />
                    <div>
                      <strong>Value assessment</strong>
                      <p>{property.predictionChoix}</p>
                    </div>
                  </div>
                )}
                {property.predictionSaison && (
                  <div className="insight">
                    <CalendarRange size={20} />
                    <div>
                      <strong>Best season to rent</strong>
                      <p>{property.predictionSaison}</p>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="tour-banner">
            <Box size={28} />
            <div>
              <h2>Virtual 3D tour</h2>
              <p>Walk through this property from home with an interactive 3D visit.</p>
            </div>
            <button type="button" className="btn btn--light" disabled>
              Coming soon
            </button>
          </section>
        </div>

        <aside className="detail__aside">
          <section className="card booking-card">
            <h2>Pricing</h2>
            {prices.length > 0 ? (
              <ul className="price-list">
                {prices.map((period) => (
                  <li key={period}>
                    <span>{PERIOD_LABELS[period]}</span>
                    <strong>{formatPrice(property[`price_${period}`])}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Price on request.</p>
            )}
            <hr />
            <BookingPanel property={property} />
          </section>
        </aside>
      </div>
    </div>
  );
}
