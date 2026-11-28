import { CircleCheck, Info, TriangleAlert } from 'lucide-react';

const ICONS = { error: TriangleAlert, success: CircleCheck, info: Info };

export default function Alert({ variant = 'error', children }) {
  if (!children) return null;
  const Icon = ICONS[variant];

  return (
    <div className={`alert alert--${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
