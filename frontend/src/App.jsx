import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import TimetablePage from './pages/TimetablePage.jsx';
import SavedTripsPage from './pages/SavedTripsPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-container">
        <p style={{ color: 'var(--muted)' }}>Checking session...</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  const [pageLocation, setPageLocation] = useState(location);
  const displayedLocation = useRef(location);

  useLayoutEffect(() => {
    const previous = displayedLocation.current;
    if (previous === location) return;

    function showPage() {
      displayedLocation.current = location;
      setPageLocation(location);
    }

    if (
      previous.pathname === location.pathname ||
      previous.pathname === '/login' ||
      location.pathname === '/login' ||
      !document.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      showPage();
      return;
    }

    let current = true;
    const transition = document.startViewTransition(() => {
      if (current) flushSync(showPage);
    });
    // A newer navigation can cancel the animation before its snapshots are ready.
    transition.ready.catch(() => {});
    return () => {
      current = false;
      transition.skipTransition();
    };
  }, [location]);

  return (
    <>
      <Navbar />
      <div key={pageLocation.pathname} className="route-content">
        <Routes location={pageLocation}>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <SearchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/timetable"
            element={
              <ProtectedRoute>
                <TimetablePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute>
                <SavedTripsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  );
}
