import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Loader from './components/Loader.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import HomePage from './pages/HomePage.jsx';

// Pages outside the landing page are loaded on demand to keep the first load small.
const PropertyDetailPage = lazy(() => import('./pages/PropertyDetailPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const ReservationsPage = lazy(() => import('./pages/ReservationsPage.jsx'));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage.jsx'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard.jsx'));
const AdminConsole = lazy(() => import('./pages/AdminConsole.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="property/:id" element={<PropertyDetailPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="reservations" element={<ReservationsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['owner']} />}>
            <Route path="owner" element={<OwnerDashboard />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="admin" element={<AdminConsole />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
