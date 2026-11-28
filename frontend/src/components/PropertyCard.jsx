import { Link } from 'react-router-dom';
import { Bath, BedDouble, MapPin } from 'lucide-react';
import { FALLBACK_PROPERTY_IMAGE, PROPERTY_TYPE_LABELS } from '../constants.js';
import { PERIOD_SUFFIX, formatPrice, getPrimaryPrice } from '../utils/format.js';
import StatusBadge from './StatusBadge.jsx';

const showFallbackImage = (event) => {
  if (event.currentTarget.src !== FALLBACK_PROPERTY_IMAGE) event.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
};

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function PropertyCard({ property, showStatus = false, actions }) {
  const price = getPrimaryPrice(property);

  return (
    <article className="property-card">
      <Link to={`/property/${property.id}`} className="property-card__link">
        <div className="property-card__media">
          <img
            src={property.images?.[0] || FALLBACK_PROPERTY_IMAGE}
            alt={property.title}
            loading="lazy"
            onError={showFallbackImage}
          />
          <span className="property-card__tag">{PROPERTY_TYPE_LABELS[property.type] ?? property.type}</span>
          {showStatus && (
            <span className="property-card__status">
              <StatusBadge status={property.status} />
            </span>
          )}
        </div>

        <div className="property-card__body">
          <h3 className="property-card__title">{property.title}</h3>
          <p className="property-card__meta">
            <MapPin size={14} />
            {property.location}
          </p>

          <div className="property-card__features">
            {property.rooms != null && (
              <span>
                <BedDouble size={14} />
                {plural(property.rooms, 'bed')}
              </span>
            )}
            {property.toilets != null && (
              <span>
                <Bath size={14} />
                {plural(property.toilets, 'bath')}
              </span>
            )}
          </div>

          <p className="property-card__price">
            {price ? (
              <>
                {formatPrice(price.amount)} <span>{PERIOD_SUFFIX[price.period]}</span>
              </>
            ) : (
              <span>Price on request</span>
            )}
          </p>
        </div>
      </Link>

      {actions && <div className="property-card__actions">{actions}</div>}
    </article>
  );
}
