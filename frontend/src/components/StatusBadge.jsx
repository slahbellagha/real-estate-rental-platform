import { capitalize } from '../utils/format.js';

export default function StatusBadge({ status }) {
  if (!status) return null;
  return <span className={`badge badge--${status}`}>{capitalize(status)}</span>;
}
