import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const REFRESH_MS = 10_000;
const ACTIONS = {
  'booking.create': ['Booking created', 'New booking conflict'],
  'booking.update': ['Booking edited', 'Booking edit conflict'],
  'booking.cancel': ['Booking cancelled', 'Booking cancellation conflict'],
  'trip.delete': ['Trip deleted', 'Trip deletion conflict'],
  'trip.create': ['Trip created', 'New trip conflict'],
};

export default function RecentActivity() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let timer;

    async function refresh() {
      try {
        const data = await apiRequest('/api/audit');
        if (!active) return;
        setEvents(data.events);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err.message);
        if (err.status === 401 || err.status === 403) {
          setEvents(null);
          return;
        }
      }

      timer = setTimeout(refresh, REFRESH_MS);
    }

    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return (
    <section className="card">
      <h2>Recent Activity</h2>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {!error && !events && <p role="status">Loading recent activity...</p>}
      {!error && events?.length === 0 && <p>No activity recorded yet.</p>}
      {events?.length > 0 && (
        <ul className="audit-events">
          {events.map(({ _id, action, status, actor, createdAt }) => (
            <li key={_id}>
              <strong>{ACTIONS[action]?.[status === 409 ? 1 : 0] || action}</strong>
              {status === 409 && <span className="pill pill-low">409 Conflict</span>}
              <span className="audit-actor">{actor}</span>
              <time dateTime={createdAt}>{new Date(createdAt).toLocaleString()}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
