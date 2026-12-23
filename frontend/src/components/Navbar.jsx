import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, bookingCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <img src="/img/bus.png" alt="Bus logo" />
          <span>Local Bus Schedule Planner</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Search Trips
          </NavLink>
          <NavLink
            to="/timetable"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            Timetable
          </NavLink>
          <NavLink
            to="/saved"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            Saved Trips
          </NavLink>
          <NavLink
            to="/bookings"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            My Bookings
            <span className="badge-count">{bookingCount}</span>
          </NavLink>
          {user.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          <span>
            Signed in as <strong>{user.username}</strong>
          </span>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
