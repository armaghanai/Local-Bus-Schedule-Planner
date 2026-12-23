import { useState } from 'react';
import ConfirmModal from './ConfirmModal.jsx';
import TicketModal from './TicketModal.jsx';
import DepartureBadge, { useNow } from './DepartureBadge.jsx';

export default function BookingRow({ booking, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [passengerName, setPassengerName] = useState(booking.passengerName);
  const [seats, setSeats] = useState(booking.seats);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [showTicket, setShowTicket] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const { trip } = booking;
  const now = useNow();
  const departed = new Date(trip.departureAt) <= now;
  const newFare = trip.fare * seats;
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
      setConfirming(false);
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
      setConfirming(false);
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
        <span>Ticket: {booking.ticketCode}</span>
      </div>
      <DepartureBadge departureAt={trip.departureAt} />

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
          <p className="fare-preview" role="status">
            {seats === booking.seats ? (
              <>Fare stays Rs. {totalFare.toLocaleString()}</>
            ) : (
              <>
                Rs. {totalFare.toLocaleString()} → <strong>Rs. {newFare.toLocaleString()}</strong> (
                {newFare > totalFare ? '+' : '−'}Rs. {Math.abs(newFare - totalFare).toLocaleString()})
              </>
            )}
          </p>
          <button type="submit" className="btn btn-primary" disabled={busy || departed}>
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
          <button type="button" className="btn btn-primary" onClick={() => setShowTicket(true)}>
            View ticket
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy || departed}
            onClick={() => setEditing(true)}
          >
            Edit Booking
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy || departed}
            onClick={() => setConfirming(true)}
          >
            Cancel Booking
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {showTicket && <TicketModal booking={booking} onClose={() => setShowTicket(false)} />}
      {confirming && (
        <ConfirmModal
          title="Cancel this booking?"
          message={`${booking.seats} seat(s) on ${trip.code}, ${trip.origin} → ${trip.destination}. This cannot be undone.`}
          confirmLabel="Cancel booking"
          keepLabel="Keep booking"
          busy={busy}
          onConfirm={handleCancelBooking}
          onClose={() => setConfirming(false)}
        />
      )}
    </article>
  );
}
