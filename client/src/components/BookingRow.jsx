import { useState } from 'react';

export default function BookingRow({ booking, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [passengerName, setPassengerName] = useState(booking.passengerName);
  const [seats, setSeats] = useState(booking.seats);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { trip } = booking;
  const totalFare = (trip?.fare || 0) * booking.seats;

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onUpdate(booking._id, {
        passengerName: passengerName.trim(),
        seats: Number(seats),
      });
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelBooking = async () => {
    setError('');
    setBusy(true);
    try {
      await onDelete(booking._id);
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
      setBusy(false);
    }
  };

  return (
    <article className="trip-card">
      <div className="trip-top">
        <div>
          <span className="pill pill-code">{trip?.code}</span>{' '}
          <span className="trip-route">
            {trip?.origin} → {trip?.destination}
          </span>
        </div>
        <strong>Total: Rs. {totalFare.toLocaleString()}</strong>
      </div>

      <div className="trip-meta">
        <span>
          Departs:{' '}
          {trip?.departureAt
            ? new Date(trip.departureAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'N/A'}
        </span>
        <span>Passenger: {booking.passengerName}</span>
        <span>Seats: {booking.seats}</span>
        <span>Bus: {trip?.busType}</span>
      </div>

      {editing ? (
        <form className="inline-book-form" onSubmit={handleSave}>
          <input
            type="text"
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
          />
          <select value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'seat' : 'seats'}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setEditing(false);
              setPassengerName(booking.passengerName);
              setSeats(booking.seats);
              setError('');
            }}
          >
            Discard
          </button>
        </form>
      ) : (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            Edit Booking
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={handleCancelBooking}
          >
            {busy ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
    </article>
  );
}
