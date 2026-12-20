import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { loginSchema, registerSchema } from '../utils/validators.js';
import { signAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';

export async function register(req, res, next) {
  try {
    const { username, password } = registerSchema.parse(req.body);
    const existing = await User.findOne({ username });
    if (existing) {
      throw new HttpError(409, 'Username is already taken.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, passwordHash, role: 'user' });
    signAuthCookie(res, user);

    return res.status(201).json({
      user: { id: user._id.toString(), username: user.username, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const normalized = username.toLowerCase();

    const user = await User.findOne({ username: normalized }).select('+passwordHash');
    if (!user) {
      throw new HttpError(401, 'Invalid username or password.');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new HttpError(401, 'Invalid username or password.');
    }

    signAuthCookie(res, user);
    return res.status(200).json({
      user: { id: user._id.toString(), username: user.username, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out.' });
}

export function me(req, res) {
  return res.status(200).json({ user: req.user });
}
