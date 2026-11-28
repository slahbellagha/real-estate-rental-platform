import { useState } from 'react';
import { PERIODS, PERIOD_LABELS } from '../utils/format.js';
import Alert from './Alert.jsx';

const TEXT_FIELDS = ['title', 'type', 'location', 'description'];
const NUMBER_FIELDS = ['rooms', 'toilets', ...PERIODS.map((period) => `price_${period}`)];

const toFormValues = (property = {}) => ({
  ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, property[field] ?? ''])),
  ...Object.fromEntries(NUMBER_FIELDS.map((field) => [field, property[field] == null ? '' : String(property[field])])),
  type: property.type ?? 'residential',
  images: (property.images ?? []).join('\n'),
});

export default function PropertyForm({ property, submitLabel = 'Save listing', onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(property));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const bind = (field) => ({
    id: `property-${field}`,
    name: field,
    value: values[field],
    onChange: (event) => setValues((current) => ({ ...current, [field]: event.target.value })),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (PERIODS.every((period) => values[`price_${period}`] === '')) {
      setError('Add at least one price so clients can book this property.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ ...values, images: values.images.split(/\s+/).filter(Boolean) });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Alert>{error}</Alert>

      <div className="form-grid">
        <div className="field field--full">
          <label htmlFor="property-title">Title</label>
          <input className="input" required placeholder="S+2 Residence Les Berges du Lac" {...bind('title')} />
        </div>

        <div className="field">
          <label htmlFor="property-type">Type</label>
          <select className="select" {...bind('type')}>
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="property-location">Location</label>
          <input className="input" required placeholder="Tunis, Les Berges du Lac" {...bind('location')} />
        </div>

        <div className="field">
          <label htmlFor="property-rooms">Bedrooms</label>
          <input className="input" type="number" min="0" {...bind('rooms')} />
        </div>

        <div className="field">
          <label htmlFor="property-toilets">Bathrooms</label>
          <input className="input" type="number" min="0" {...bind('toilets')} />
        </div>

        <div className="field field--full">
          <label htmlFor="property-description">Description</label>
          <textarea className="textarea" rows={4} placeholder="Describe the property, its surroundings and amenities." {...bind('description')} />
        </div>

        <div className="field field--full">
          <label htmlFor="property-images">Photo URLs</label>
          <textarea className="textarea" rows={2} placeholder="https://… (one link per line)" {...bind('images')} />
          <span className="field__hint">The first photo is used as the cover image.</span>
        </div>

        <fieldset className="field--full price-fieldset">
          <legend>Prices (TND) — fill in the rental periods you offer</legend>
          <div className="form-grid form-grid--4">
            {PERIODS.map((period) => (
              <div className="field" key={period}>
                <label htmlFor={`property-price_${period}`}>{PERIOD_LABELS[period]}</label>
                <input className="input" type="number" min="0" step="10" {...bind(`price_${period}`)} />
              </div>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
