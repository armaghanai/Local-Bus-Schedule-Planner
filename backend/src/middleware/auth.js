import jwt from 'jsonwebtoken';

const getCookieName = () => process.env.COOKIE_NAME || 'bus_planner_token';
const getJwtSecret = () => process.env.JWT_SECRET || 'dev-only-secret-change-in-env';

export function signAuthCookie(res, user) {
  const payload = {
    sub: user._id.toString(),
    username: user.username,
    role: user.role,
  };

  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });

  res.cookie(getCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(getCookieName(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[getCookieName()];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      id: decoded.sub,
      username: decoded.username,
      role: decoded.role,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Forbidden: admin access required.' });
    }
    return next();
  };
}
