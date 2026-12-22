import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';

export default function TripManifest({ trip, onClose }) {
  const dialogRef = useRef(null);
  const [passengers, setPassengers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const tripId = trip._id;
  useEffect(() => {
    let active = true;
    apiRequest(`/api/trips/${tripId}/manifest`)
      .then((data) => {
        if (active) setPassengers(data.passengers);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [tripId]);

  const close = () => {
    dialogRef.current.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="manifest-dialog card"
      aria-labelledby="manifest-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="manifest-header">
        <h2 id="manifest-title">Passenger Manifest · {trip.code}</h2>
        <button type="button" className="btn btn-secondary" onClick={close}>Close</button>
      </div>
      <p>{trip.origin} → {trip.destination}</p>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {!error && !passengers && <p role="status">Loading passengers...</p>}
      {passengers?.length === 0 && <p>No passengers booked for this trip.</p>}
      {passengers?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Passenger</th>
                <th scope="col">Seats</th>
                <th scope="col">Ticket Code</th>
              </tr>
            </thead>
            <tbody>
              {passengers.map((passenger) => (
                <tr key={passenger._id}>
                  <td>{passenger.passengerName}</td>
                  <td>{passenger.seats}</td>
                  <td>{passenger.ticketCode || 'Unavailable'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </dialog>
  );
}
