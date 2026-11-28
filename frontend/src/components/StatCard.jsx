export default function StatCard({ icon: Icon, label, value, tone = 'brand' }) {
  return (
    <div className="stat-card">
      <span className={`stat-card__icon tone--${tone}`}>
        <Icon size={22} />
      </span>
      <div>
        <div className={`stat-card__value text--${tone}`}>{value}</div>
        <div className="stat-card__label">{label}</div>
      </div>
    </div>
  );
}
