export default function BookingLimitMeter({ used, max }) {
  const left = Math.max(0, max - used);
  const level = left === 0 ? 'full' : left === 1 ? 'near' : 'ok';

  return (
    <div className={`limit-meter limit-${level}`}>
      <div className="limit-text">
        <strong>
          {used} / {max} active bookings
        </strong>
        <span>{left === 0 ? 'Limit reached. Cancel one to book again.' : `${left} more available`}</span>
      </div>
      <progress value={used} max={max} aria-label="Active bookings used" />
    </div>
  );
}
