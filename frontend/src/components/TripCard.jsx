import { useState } from 'react';
import DepartureBadge, { useNow } from './DepartureBadge.jsx';

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function TripCard({ trip, onBook }) {
  const [open, setOpen] = useState(false);
  const [passengerName, setPassengerName] = useState('');
  const [seats, setSeats] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const soldOut = trip.remainingSeats <= 0;
  const now = useNow();
  const departed = new Date(trip.departureAt) <= now;
  const seatPillClass = soldOut
    ? 'pill-soldout'
    : trip.remainingSeats <= 5
      ? 'pill-low'
      : 'pill-seats';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onBook({
        tripId: trip._id,
        passengerName: passengerName.trim(),
        seats: Number(seats),
      });
      setPassengerName('');
      setSeats(1);
      setOpen(false);
    } catch (err) {
      setError(err.message || 'Could not complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="trip-card">
      <div className="trip-top">
        <div>
          <span className="pill pill-code">{trip.code}</span>{' '}
          <span className="trip-route">
            {trip.origin} → {trip.destination}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className="pill pill-class">{trip.busType}</span>
          <span className={`pill ${seatPillClass}`}>
            {soldOut ? 'Sold Out' : `${trip.remainingSeats} seats left`}
          </span>
          <span className="trip-price">Rs. {trip.fare.toLocaleString()}</span>
        </div>
      </div>

      <div className="trip-meta">
        <span>Departs: {formatDateTime(trip.departureAt)}</span>
        <span>Duration: {formatDuration(trip.durationMins)}</span>
        <span>Bus: {trip.busType}</span>
        <span>Capacity: {trip.capacity}</span>
      </div>
      <DepartureBadge departureAt={trip.departureAt} />

      {!open ? (
        <div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={soldOut || departed}
            onClick={() => setOpen(true)}
          >
            {departed ? 'Departed' : soldOut ? 'Sold Out' : 'Book Seat'}
          </button>
        </div>
      ) : (
        <form className="inline-book-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Passenger full name"
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
          />
          <select
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            aria-label="Seats"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n} disabled={n > trip.remainingSeats}>
                {n} {n === 1 ? 'seat' : 'seats'}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" disabled={submitting || departed}>
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setOpen(false);
              setError('');
            }}
          >
            Cancel
          </button>
          {error && <div className="alert alert-error" style={{ width: '100%' }}>{error}</div>}
        </form>
      )}
    </article>
  );
}
