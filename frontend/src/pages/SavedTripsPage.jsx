import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import TripCard from '../components/TripCard.jsx';
import DisruptionBanner from '../components/DisruptionBanner.jsx';

export default function SavedTripsPage() {
  const { refreshBookingCount } = useAuth();
  const [savedTrips, setSavedTrips] = useState([]);
  const [disruptions, setDisruptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSavedTrips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [savedRes, disruptionsRes] = await Promise.all([
        apiRequest('/api/saved-trips'),
        apiRequest('/api/disruptions').catch(() => ({ disruptions: [] })),
      ]);
      setSavedTrips(savedRes.savedTrips || []);
      setDisruptions(disruptionsRes.disruptions || []);
    } catch (err) {
      setError(err.message || 'Could not load saved trips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavedTrips();
  }, [loadSavedTrips]);

  const handleToggleSave = async (tripId) => {
    setFeedback('');
    await apiRequest(`/api/saved-trips/${tripId}`, { method: 'DELETE' });
    setSavedTrips((prev) => prev.filter((t) => t._id !== tripId));
    setFeedback('Removed trip from Saved Trips.');
  };

  const handleBook = async (payload) => {
    setFeedback('');
    await apiRequest('/api/bookings', {
      method: 'POST',
      body: payload,
    });
    setFeedback('Booking confirmed! Check My Bookings to review or edit.');
    await Promise.all([loadSavedTrips(), refreshBookingCount()]);
  };

  return (
    <div className="page-container">
      <DisruptionBanner disruptions={disruptions} />

      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <h2>Saved Trips ({savedTrips.length})</h2>
          <Link to="/" className="btn btn-primary">
            Explore Schedules
          </Link>
        </div>

        <p style={{ marginTop: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
          Bookmark routes to compare departure times, fare notes, and live seat availability before
          booking.
        </p>

        {feedback && <div className="alert alert-success">{feedback}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading saved trips...</p>
        ) : savedTrips.length === 0 ? (
          <div className="alert alert-info">
            You have not saved any trips yet. Click <strong>Save Trip</strong> on any departure in{' '}
            <Link to="/">Search Trips</Link> to bookmark it here.
          </div>
        ) : (
          <div className="trips-grid">
            {savedTrips.map((trip) => {
              const routeKey = `${trip.origin} → ${trip.destination}`;
              const tripDisruptions = disruptions.filter((d) => d.route === routeKey);
              return (
                <TripCard
                  key={trip._id}
                  trip={trip}
                  onBook={handleBook}
                  isSaved
                  onToggleSave={handleToggleSave}
                  disruptions={tripDisruptions}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
