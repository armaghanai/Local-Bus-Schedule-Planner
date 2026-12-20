import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client.js';

export default function TimetablePage() {
  const [trips, setTrips] = useState([]);
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/trips')
      .then((data) => setTrips(data.trips || []))
      .catch((err) => setError(err.message || 'Could not load timetable.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    if (!q) return trips;
    return trips.filter(
      (t) =>
        t.origin.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q)
    );
  }, [trips, cityFilter]);

  return (
    <div className="page-container">
      <section className="card">
        <h2>Full Upcoming Timetable</h2>
        <div className="field" style={{ maxWidth: '340px', marginBottom: '16px' }}>
          <label htmlFor="city-filter">Filter by city or bus code</label>
          <input
            id="city-filter"
            type="text"
            placeholder="e.g. Lahore, Peshawar, FM-05"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          />
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading timetable...</p>
        ) : filtered.length === 0 ? (
          <div className="alert alert-info">No upcoming trips match "{cityFilter}".</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Route</th>
                  <th>Departure</th>
                  <th>Duration</th>
                  <th>Class</th>
                  <th>Fare</th>
                  <th>Seats Left</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <strong>{t.code}</strong>
                    </td>
                    <td>
                      {t.origin} → {t.destination}
                    </td>
                    <td>
                      {new Date(t.departureAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>{t.durationMins} mins</td>
                    <td>{t.busType}</td>
                    <td>Rs. {t.fare.toLocaleString()}</td>
                    <td>
                      {t.remainingSeats > 0 ? `${t.remainingSeats} / ${t.capacity}` : 'Sold Out'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
