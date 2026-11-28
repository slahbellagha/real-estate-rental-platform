import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      action={<Link to="/" className="btn btn--primary">Back to home</Link>}
    >
      The page you are looking for does not exist or has been moved.
    </EmptyState>
  );
}
