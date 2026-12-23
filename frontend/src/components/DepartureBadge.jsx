import { useEffect, useState } from 'react';

// Re-renders periodically so countdowns and locks update without a page refresh
export function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

// Shown only in the last 24 hours before departure, and after it
export default function DepartureBadge({ departureAt }) {
  const now = useNow();
  const mins = Math.ceil((new Date(departureAt) - now) / 60000);
  if (mins > 24 * 60) return null;

  if (mins <= 0) return <span className="depart-badge depart-locked">Departed, booking locked</span>;

  const h = Math.floor(mins / 60);
  const time = h > 0 ? `${h}h ${mins % 60}m` : `${mins}m`;
  return (
    <span className={`depart-badge ${mins <= 60 ? 'depart-urgent' : ''}`}>
      {mins <= 60 ? `Booking locks in ${time}` : `Departs in ${time}`}
    </span>
  );
}
