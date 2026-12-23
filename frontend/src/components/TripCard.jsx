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

export default function TripCard({
  trip,
  onBook,
  cheapest,
  fastest,
  isSaved = false,
  onToggleSave,
  disruptions = [],
}) {
  const [open, setOpen] = useState(false);
  const [passengerName, setPassengerName] = useState('');
  const [seats, setSeats] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const capacity = trip.capacity ?? 40;
  const booked = trip.bookedSeats ?? Math.max(0, capacity - (trip.remainingSeats ?? capacity));
  const remaining = trip.remainingSeats ?? Math.max(0, capacity - booked);
  const occupancyPct = Math.min(100, Math.round((booked / capacity) * 100));

  const soldOut = remaining <= 0;
  const lowSeats = !soldOut && remaining <= 5;
  const now = useNow();
  const departed = new Date(trip.departureAt) <= now;
  const seatPillClass = soldOut
    ? 'pill-soldout'
    : lowSeats
      ? 'pill-low'
      : 'pill-seats';

  const fillClass = soldOut || occupancyPct >= 90
    ? 'is-critical'
    : occupancyPct >= 70 || lowSeats
      ? 'is-warning'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onBook(
        {
          tripId: trip._id,
          passengerName: passengerName.trim(),
          seats: Number(seats),
        },
        trip
      );
      setPassengerName('');
      setSeats(1);
      setOpen(false);
    } catch (err) {
      if (err.code === 'SEAT_CONFLICT' && typeof err.data?.remainingSeats === 'number') {
        const nextMax = Math.max(1, err.data.remainingSeats);
        if (seats > nextMax) setSeats(nextMax);
      }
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
          {cheapest && <span className="pill pill-cheapest">Cheapest</span>}
          {fastest && <span className="pill pill-fastest">Fastest</span>}
          <span className={`pill ${seatPillClass}`}>
            {soldOut
              ? 'Sold Out'
              : lowSeats
                ? `Only ${remaining} left`
                : `${remaining} seats left`}
          </span>
          <span className="trip-price">Rs. {trip.fare.toLocaleString()}</span>
        </div>
      </div>

      <div className="trip-meta">
        <span>Departs: {formatDateTime(trip.departureAt)}</span>
        <span>Duration: {formatDuration(trip.durationMins)}</span>
        <span>Bus: {trip.busType}</span>
      </div>

      {trip.fareNote && (
        <div className="fare-note">
          <strong>Fare note:</strong> {trip.fareNote}
        </div>
      )}

      {disruptions.length > 0 && (
        <div className="trip-disruption-note" role="status">
          <strong>Notice:</strong> {disruptions[0].title} — {disruptions[0].message}
        </div>
      )}

      <div className="capacity-meter" aria-label={`${booked} of ${capacity} seats booked`}>
        <div className="capacity-header">
          <span>
            Seat Occupancy: <strong>{booked} / {capacity} booked</strong>
          </span>
          <span>{occupancyPct}% full</span>
        </div>
        <div className="capacity-bar">
          <div className={`capacity-fill ${fillClass}`} style={{ width: `${occupancyPct}%` }} />
        </div>
      </div>
      <DepartureBadge departureAt={trip.departureAt} />

      {!open ? (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={soldOut || departed}
            onClick={() => setOpen(true)}
          >
            {departed ? 'Departed' : soldOut ? 'Sold Out' : 'Book Seat'}
          </button>
          {onToggleSave && (
            <button
              type="button"
              className={`btn btn-secondary ${isSaved ? 'btn-saved' : ''}`}
              disabled={saving}
              aria-pressed={isSaved}
              onClick={async () => {
                setSaving(true);
                try {
                  await onToggleSave(trip._id, isSaved);
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? 'Saving...' : isSaved ? '★ Saved' : '☆ Save Trip'}
            </button>
          )}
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
              <option key={n} value={n} disabled={n > remaining}>
                {n} {n === 1 ? 'seat' : 'seats'}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" disabled={submitting || soldOut || departed}>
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
