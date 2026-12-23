import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import TripManifest from '../components/TripManifest.jsx';
import RecentActivity from '../components/RecentActivity.jsx';

export default function AdminPage() {
  const [routes, setRoutes] = useState([]);
  const [totals, setTotals] = useState({
    totalTrips: 0,
    totalCapacity: 0,
    totalBookedSeats: 0,
    totalRevenue: 0,
  });
  const [trips, setTrips] = useState([]);
  const [disruptions, setDisruptions] = useState([]);
  const [showDeparted, setShowDeparted] = useState(false);
  const [manifestTrip, setManifestTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [form, setForm] = useState({
    code: '',
    origin: '',
    destination: '',
    departureAt: '',
    durationMins: 180,
    fare: 1500,
    fareNote: '',
    busType: 'Executive',
    capacity: 40,
  });

  const [disruptionForm, setDisruptionForm] = useState({
    title: '',
    route: '',
    severity: 'warning',
    message: '',
  });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, tripsRes, disruptionsRes] = await Promise.all([
        apiRequest('/api/admin/summary'),
        apiRequest('/api/trips?includePast=true'),
        apiRequest('/api/disruptions?all=true'),
      ]);
      setRoutes(summaryRes.routes || []);
      setTotals(summaryRes.totals || {});
      setTrips(tripsRes.trips || []);
      setDisruptions(disruptionsRes.disruptions || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/trips', {
        method: 'POST',
        body: {
          ...form,
          durationMins: Number(form.durationMins),
          fare: Number(form.fare),
          capacity: Number(form.capacity),
        },
      });
      setFeedback(`Created trip ${form.code.toUpperCase()}.`);
      setForm({
        code: '',
        origin: '',
        destination: '',
        departureAt: '',
        durationMins: 180,
        fare: 1500,
        fareNote: '',
        busType: 'Executive',
        capacity: 40,
      });
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Failed to create trip.');
    }
  };

  const handleDelete = async (id, code) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/trips/${id}`, { method: 'DELETE' });
      setFeedback(`Deleted trip ${code}.`);
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Failed to delete trip.');
    }
  };

  const handleCreateDisruption = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/disruptions', {
        method: 'POST',
        body: disruptionForm,
      });
      setFeedback(`Published service disruption notice "${disruptionForm.title}".`);
      setDisruptionForm({ title: '', route: '', severity: 'warning', message: '' });
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Failed to publish disruption notice.');
    }
  };

  const handleToggleDisruption = async (item) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/disruptions/${item._id}`, {
        method: 'PATCH',
        body: { active: !item.active },
      });
      setFeedback(
        `Marked "${item.title}" as ${item.active ? 'resolved' : 'active'}.`
      );
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Failed to update disruption notice.');
    }
  };

  const handleDeleteDisruption = async (item) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/disruptions/${item._id}`, { method: 'DELETE' });
      setFeedback(`Deleted disruption notice "${item.title}".`);
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Failed to delete disruption notice.');
    }
  };

  const now = Date.now();
  const visibleTrips = trips.filter((trip) => (new Date(trip.departureAt) <= now) === showDeparted);
  if (showDeparted) visibleTrips.reverse();

  return (
    <div className="page-container">
      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="card">
        <h2>Add New Trip</h2>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field">
            <label htmlFor="code">Bus Code</label>
            <input
              id="code"
              type="text"
              placeholder="FM-25"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-origin">Origin</label>
            <input
              id="admin-origin"
              type="text"
              placeholder="Lahore"
              value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-dest">Destination</label>
            <input
              id="admin-dest"
              type="text"
              placeholder="Islamabad"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="dep-at">Departure</label>
            <input
              id="dep-at"
              type="datetime-local"
              value={form.departureAt}
              onChange={(e) => setForm({ ...form, departureAt: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="dur">Duration (mins)</label>
            <input
              id="dur"
              type="number"
              min={15}
              value={form.durationMins}
              onChange={(e) => setForm({ ...form, durationMins: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="fare">Fare (Rs.)</label>
            <input
              id="fare"
              type="number"
              min={50}
              value={form.fare}
              onChange={(e) => setForm({ ...form, fare: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="bus-type">Bus Class</label>
            <select
              id="bus-type"
              value={form.busType}
              onChange={(e) => setForm({ ...form, busType: e.target.value })}
            >
              <option value="Standard">Standard</option>
              <option value="Executive">Executive</option>
              <option value="Executive Plus">Executive Plus</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="cap">Seat Capacity</label>
            <input
              id="cap"
              type="number"
              min={1}
              max={100}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="fare-note">Fare Note (Optional)</label>
            <input
              id="fare-note"
              type="text"
              placeholder="e.g. 20kg luggage + snack box"
              maxLength={200}
              value={form.fareNote}
              onChange={(e) => setForm({ ...form, fareNote: e.target.value })}
            />
          </div>

          <div className="field">
            <button type="submit" className="btn btn-primary">
              Create Trip
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Route Occupancy & Revenue Summary</h2>
        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading summary...</p>
        ) : (
          <>
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Total Trips</div>
                <div className="kpi-value">{totals.totalTrips || 0}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Booked Seats</div>
                <div className="kpi-value">
                  {totals.totalBookedSeats || 0} / {totals.totalCapacity || 0}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Sold Out Trips</div>
                <div className="kpi-value">{totals.soldOutTrips || 0}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Overall Occupancy</div>
                <div className="kpi-value">
                  {totals.totalCapacity
                    ? `${Math.round((totals.totalBookedSeats / totals.totalCapacity) * 1000) / 10}%`
                    : '0%'}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Est. Revenue</div>
                <div className="kpi-value">
                  Rs. {(totals.totalRevenue || 0).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Trips</th>
                    <th>Booked / Capacity</th>
                    <th>Occupancy</th>
                    <th>Est. Fare Total</th>
                  </tr>
                </thead>
                <tbody>
                  {routes.map((r) => (
                    <tr key={r.route}>
                      <td>
                        <strong>{r.route}</strong>
                      </td>
                      <td>{r.tripCount}</td>
                      <td>
                        {r.bookedSeats} / {r.totalCapacity}
                      </td>
                      <td>
                        <div className="admin-occupancy">
                          <progress
                            aria-label={`${r.route} occupancy`}
                            max="100"
                            value={r.occupancyPct}
                          />
                          <span>{r.occupancyPct}%</span>
                        </div>
                      </td>
                      <td>Rs. {r.estimatedRevenue.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>Manage Trips</h2>
        <div className="quick-filters admin-trip-filters" role="group" aria-label="Trip status">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={!showDeparted}
            onClick={() => setShowDeparted(false)}
          >
            Upcoming
          </button>
          <button
            type="button"
            className="filter-chip"
            aria-pressed={showDeparted}
            onClick={() => setShowDeparted(true)}
          >
            Departed
          </button>
        </div>
        {loading && <p>Loading trips...</p>}
        {!loading && !error && visibleTrips.length === 0 && (
          <p>No {showDeparted ? 'departed' : 'upcoming'} trips.</p>
        )}
        {!loading && visibleTrips.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Route</th>
                  <th>Departure</th>
                  <th>Seats Left</th>
                  <th>Fare</th>
                  {!showDeparted && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {visibleTrips.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <button
                        type="button"
                        className="manifest-link"
                        aria-label={`View passenger manifest for ${t.code}`}
                        onClick={() => setManifestTrip(t)}
                      >
                        {t.code}
                      </button>
                    </td>
                    <td>
                      {t.origin} → {t.destination}
                    </td>
                    <td>{new Date(t.departureAt).toLocaleString()}</td>
                    <td>
                      {t.remainingSeats} / {t.capacity}
                    </td>
                    <td>Rs. {t.fare.toLocaleString()}</td>
                    {!showDeparted && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDelete(t._id, t.code)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <h2>Service Disruption Notices</h2>
        <form className="form-grid" onSubmit={handleCreateDisruption}>
          <div className="field">
            <label htmlFor="dis-title">Notice Title</label>
            <input
              id="dis-title"
              type="text"
              placeholder="M-2 Fog Delay"
              value={disruptionForm.title}
              onChange={(e) => setDisruptionForm({ ...disruptionForm, title: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dis-route">Affected Route</label>
            <input
              id="dis-route"
              type="text"
              placeholder="Rawalpindi → Lahore"
              value={disruptionForm.route}
              onChange={(e) => setDisruptionForm({ ...disruptionForm, route: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dis-sev">Severity</label>
            <select
              id="dis-sev"
              value={disruptionForm.severity}
              onChange={(e) => setDisruptionForm({ ...disruptionForm, severity: e.target.value })}
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="dis-msg">Message</label>
            <input
              id="dis-msg"
              type="text"
              placeholder="Describe the delay, detour, or gate change..."
              value={disruptionForm.message}
              onChange={(e) => setDisruptionForm({ ...disruptionForm, message: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <button type="submit" className="btn btn-primary">
              Publish Notice
            </button>
          </div>
        </form>

        {disruptions.length > 0 && (
          <div className="table-wrap" style={{ marginTop: '16px' }}>
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Route</th>
                  <th>Title & Message</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {disruptions.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <span className={`pill pill-severity-${d.severity}`}>{d.severity}</span>
                    </td>
                    <td>{d.route}</td>
                    <td>
                      <strong>{d.title}</strong>
                      <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>{d.message}</div>
                    </td>
                    <td>{d.active ? 'Active' : 'Resolved'}</td>
                    <td style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleToggleDisruption(d)}
                      >
                        {d.active ? 'Resolve' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDeleteDisruption(d)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RecentActivity />
      {manifestTrip && (
        <TripManifest trip={manifestTrip} onClose={() => setManifestTrip(null)} />
      )}
    </div>
  );
}
