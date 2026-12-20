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

  return (
    <div
      className="login-backdrop"
      style={{
        backgroundImage:
          'linear-gradient(rgba(27,31,59,0.72), rgba(27,31,59,0.72)), url(/img/map.jpeg)',
      }}
    >
      <div className="login-box">
        <div>
          <h1>Local Bus Schedule Planner</h1>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
            {mode === 'login' ? 'Sign in to search and book trips.' : 'Create a passenger account.'}
          </p>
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
              placeholder="e.g. test"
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
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log In'
                : 'Create Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', fontSize: '0.9rem' }}>
          {mode === 'login' ? (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Need an account? Register
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Already have an account? Log In
            </button>
          )}
        </div>

        <div className="demo-hints">
          <strong>Demo accounts:</strong>
          <div>
            User: <code>test</code> / <code>test123</code> (also <code>bob</code>, <code>carol</code>)
          </div>
          <div>
            Admin: <code>admin</code> / <code>admin123</code>
          </div>
        </div>
      </div>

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
