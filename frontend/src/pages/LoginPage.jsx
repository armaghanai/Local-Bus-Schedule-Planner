import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username.trim(), password);
      } else {
        await register(username.trim(), password);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (u, p) => {
    setMode('login');
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div
      className="login-shell"
      style={{
        backgroundImage:
          'linear-gradient(rgba(27,31,59,0.28), rgba(27,31,59,0.35)), url(/img/map.jpeg)',
      }}
    >
      <header className="login-header">
        <h1>Local Bus Schedule Planner</h1>
        <p>Log in to plan trips and manage your bookings.</p>
      </header>

      <main className="login-main">
        <div className="login-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ marginBottom: 0 }}>
              {mode === 'login' ? 'Login' : 'Create Account'}
            </h2>
            <span className="pill pill-code">MERN Portal</span>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log in'
                    : 'Register'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {mode === 'login' ? 'Create account' : 'Back to login'}
              </button>
            </div>
          </form>

          <div className="demo-hints">
            <span>Quick-fill demo accounts:</span>
            <div className="demo-pills">
              <button
                type="button"
                className="demo-pill-btn"
                onClick={() => fillDemo('test', 'test123')}
              >
                User: test / test123
              </button>
              <button
                type="button"
                className="demo-pill-btn"
                onClick={() => fillDemo('admin', 'admin123')}
              >
                Admin: admin / admin123
              </button>
            </div>
          </div>
        </div>
      </main>

      <div className="moving-bus login-road" aria-hidden="true">
        <div className="convoy">
          <img src="/img/bus.png" alt="" />
          <img src="/img/bus.png" alt="" />
          <img src="/img/bus.png" alt="" />
        </div>
      </div>
    </div>
  );
}
