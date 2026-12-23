import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import BookingLimitMeter from '../components/BookingLimitMeter.jsx';
import BookingRow from '../components/BookingRow.jsx';

export default function MyBookingsPage() {
  const { refreshBookingCount } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [maxBookings, setMaxBookings] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/bookings');
      setBookings(data.bookings || []);
      if (data.maxActiveBookings) setMaxBookings(data.maxActiveBookings);
    } catch (err) {
      setError(err.message || 'Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleUpdate = async (id, payload) => {
    setFeedback('');
    await apiRequest(`/api/bookings/${id}`, {
      method: 'PUT',
      body: payload,
    });
    setFeedback('Booking updated.');
    await Promise.all([loadBookings(), refreshBookingCount()]);
  };

  const handleDelete = async (id) => {
    setFeedback('');
    await apiRequest(`/api/bookings/${id}`, { method: 'DELETE' });
    setFeedback('Booking cancelled.');
    await Promise.all([loadBookings(), refreshBookingCount()]);
  };

  return (
    <div className="page-container">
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
          <h2>
            My Active Bookings
          </h2>
          <Link to="/" className="btn btn-primary">
            Book Another Trip
          </Link>
        </div>

        <p style={{ marginTop: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
          Only upcoming departures appear here. Departed trips are locked and hidden automatically.
        </p>

        {!loading && !error && <BookingLimitMeter used={bookings.length} max={maxBookings} />}

        {feedback && <div className="alert alert-success">{feedback}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="alert alert-info">
            You have no active bookings yet. Head to <Link to="/">Search Trips</Link> to reserve a
            seat.
          </div>
        ) : (
          <div className="trips-grid" style={{ marginTop: '14px' }}>
            {bookings.map((b) => (
              <BookingRow
                key={b._id}
                booking={b}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
