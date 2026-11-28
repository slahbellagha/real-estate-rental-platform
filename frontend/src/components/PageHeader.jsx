export default function PageHeader({ title, accent, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-header__title">
          {title} {accent && <span className="accent">{accent}</span>}
        </h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}
