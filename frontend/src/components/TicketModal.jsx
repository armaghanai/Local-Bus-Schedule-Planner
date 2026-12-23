import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Modal from './Modal.jsx';

export default function TicketModal({ booking, onClose }) {
  const { trip, ticketCode, passengerName, seats } = booking;
  const [qr, setQr] = useState('');

  useEffect(() => {
    QRCode.toDataURL(ticketCode, { width: 320, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [ticketCode]);

  const rows = [
    ['Passenger', passengerName],
    ['From', trip.origin],
    ['To', trip.destination],
    ['Departure', new Date(trip.departureAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })],
    ['Bus', `${trip.code}, ${trip.busType}`],
    ['Seats', seats],
    ['Total fare', `Rs. ${(trip.fare * seats).toLocaleString()}`],
  ];

  return (
    <Modal label={`E-ticket ${ticketCode}`} onClose={onClose}>
      <div className="ticket">
        <h3>Local Bus E-Ticket</h3>
        <dl>
          {rows.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="ticket-ref">
          {qr && <img src={qr} alt={`QR code for ticket ${ticketCode}`} />}
          <strong>{ticketCode}</strong>
          <span>Show this code when boarding.</span>
        </div>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!qr}>
          Print or save as PDF
        </button>
      </div>
    </Modal>
  );
}
