import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import TripCard from '../components/TripCard.jsx';

const SORT_STORAGE_KEY = 'bus_planner_sort';
const BUS_TYPES = ['Standard', 'Executive', 'Executive Plus'];

export default function SearchPage() {
  const { refreshBookingCount } = useAuth();

  const [cities, setCities] = useState([]);
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [busType, setBusType] = useState('');
  const [sort, setSort] = useState(() => localStorage.getItem(SORT_STORAGE_KEY) || 'departure');

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [conflictToast, setConflictToast] = useState(null);

  const latestTripRequest = useRef(0);

  useEffect(() => {
    localStorage.setItem(SORT_STORAGE_KEY, sort);
  }, [sort]);

  useEffect(() => {
    apiRequest('/api/trips/meta/cities')
      .then((data) => {
        setCities(data.cities || []);
        setPopularRoutes(data.popularRoutes || []);
      })
      .catch(() => setCities([]));
  }, []);

  const loadTrips = useCallback(async () => {
    const requestId = ++latestTripRequest.current;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (origin) params.set('origin', origin);
      if (destination) params.set('destination', destination);
      if (date) params.set('date', date);
      if (busType) params.set('busType', busType);
      if (sort) params.set('sort', sort);

      const data = await apiRequest(`/api/trips?${params.toString()}`);
      if (requestId === latestTripRequest.current) setTrips(data.trips || []);
    } catch (err) {
      if (requestId === latestTripRequest.current) {
        setTrips([]);
        setError(err.message || 'Failed to load trips.');
      }
    } finally {
      if (requestId === latestTripRequest.current) setLoading(false);
    }
  }, [origin, destination, date, busType, sort]);

  useEffect(() => {
    loadTrips();
    return () => {
      latestTripRequest.current += 1;
    };
  }, [loadTrips]);

  const handleBook = async (payload, trip) => {
    setFeedback('');
    setConflictToast(null);
    try {
      await apiRequest('/api/bookings', {
        method: 'POST',
        body: payload,
      });
      setFeedback('Booking confirmed! Check My Bookings to review or edit.');
      await Promise.all([loadTrips(), refreshBookingCount()]);
    } catch (err) {
      if (err.status === 409) {
        // Sync live seat counts immediately when a concurrent booking or cap conflict happens
        await loadTrips();
        setConflictToast({
          tripCode: trip?.code || 'Bus',
          message:
            err.code === 'SEAT_CONFLICT'
              ? `${err.message} Availability has been refreshed.`
              : err.message,
        });
      }
      throw err;
    }
  };

  const handleReset = () => {
    setOrigin('');
    setDestination('');
    setDate('');
    setBusType('');
  };

  const cheapestFare = trips.reduce((lowest, trip) => Math.min(lowest, trip.fare), Infinity);
  const fastestDuration = trips.reduce((lowest, trip) => Math.min(lowest, trip.durationMins), Infinity);

  return (
    <div className="page-container">
      <section className="hero-banner">
        <h1>Find Your Next Inter-City Bus</h1>
        <p>Live seat availability across upcoming departures. Up to 5 active bookings per account.</p>
        <div className="moving-bus" aria-hidden="true">
          <div className="convoy">
            <img src="/img/bus.png" alt="" />
            <img src="/img/bus.png" alt="" />
            <img src="/img/bus.png" alt="" />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Search & Filter Trips</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="origin">From</label>
            <select id="origin" value={origin} onChange={(e) => setOrigin(e.target.value)}>
              <option value="">All origins</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="destination">To</label>
            <select
              id="destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">All destinations</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="date">Departure Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="busType">Bus Class</label>
            <select id="busType" value={busType} onChange={(e) => setBusType(e.target.value)}>
              <option value="">All classes</option>
              {BUS_TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>

          <div className="field">
            <label htmlFor="sort">Sort By</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="departure">Earliest Departure</option>
              <option value="fare">Lowest Fare</option>
              <option value="duration">Shortest Duration</option>
            </select>
          </div>

          <div className="field">
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Clear Filters
            </button>
          </div>
        </div>
        <div className="quick-filters" role="group" aria-label="Bus class shortcuts">
          <span>Bus class</span>
          {BUS_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className="filter-chip"
              aria-pressed={busType === type}
              onClick={() => setBusType(busType === type ? '' : type)}
            >
              {type}
            </button>
          ))}
        </div>
        {popularRoutes.length > 0 && (
          <div className="quick-filters" role="group" aria-label="Popular routes">
            <span>Popular routes</span>
            {popularRoutes.map(({ origin: from, destination: to }) => {
              const selected = origin === from && destination === to;
              return (
                <button
                  key={JSON.stringify([from, to])}
                  type="button"
                  className="filter-chip"
                  aria-pressed={selected}
                  onClick={() => {
                    setOrigin(selected ? '' : from);
                    setDestination(selected ? '' : to);
                  }}
                >
                  {from} → {to}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {conflictToast && (
        <div className="sync-toast" role="alert">
          <div>
            <strong>{conflictToast.tripCode} sync notice:</strong> {conflictToast.message}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={loadTrips}>
              Refresh Seats
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConflictToast(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="card">
        <h2>Upcoming Departures ({trips.length})</h2>
        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading available trips...</p>
        ) : !error && (trips.length === 0 ? (
          <div className="alert alert-info">
            No upcoming buses match your filters. Try clearing the date or city selection.
          </div>
        ) : (
          <div className="trips-grid">
            {trips.map((trip) => (
              <TripCard
                key={trip._id}
                trip={trip}
                onBook={handleBook}
                cheapest={trip.fare === cheapestFare}
                fastest={trip.durationMins === fastestDuration}
              />
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}