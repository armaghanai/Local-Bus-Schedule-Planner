import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import tripsRoutes from './routes/trips.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import ticketsRoutes from './routes/tickets.routes.js';
import auditRoutes from './routes/audit.routes.js';
import disruptionsRoutes from './routes/disruptions.routes.js';
import savedTripsRoutes from './routes/savedTrips.routes.js';
import { adminSummary } from './controllers/trips.controller.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  const production = process.env.NODE_ENV === 'production';

  // Direct connections use the socket IP. Render requests pass through its proxy.
  app.set('trust proxy', process.env.RENDER === 'true' ? 1 : false);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        upgradeInsecureRequests: production ? [] : null,
      },
    },
    strictTransportSecurity: production,
  }));
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const rateLimitHeaders = { standardHeaders: 'draft-8', legacyHeaders: false };
  app.use('/api', rateLimit({
    ...rateLimitHeaders,
    windowMs: 60_000,
    limit: 240,
    message: { error: 'Too many requests. Please try again shortly.' },
  }));
  app.post('/api/auth/login', rateLimit({
    ...rateLimitHeaders,
    windowMs: 15 * 60_000,
    limit: 30,
    skipSuccessfulRequests: true,
    message: { error: 'Too many sign-in attempts. Please try again later.' },
  }));
  app.post('/api/auth/register', rateLimit({
    ...rateLimitHeaders,
    windowMs: 15 * 60_000,
    limit: 10,
    message: { error: 'Too many registration attempts. Please try again later.' },
  }));
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRoutes);
  app.use('/api/trips', tripsRoutes);
  app.use('/api/bookings', bookingsRoutes);
  app.use('/api/tickets', ticketsRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/disruptions', disruptionsRoutes);
  app.use('/api/saved-trips', savedTripsRoutes);
  app.get('/api/admin/summary', requireAuth, requireRole('admin'), adminSummary);

  // In production (Docker), serve the built Vite frontend from ../public
  const publicDir = path.resolve(__dirname, '../public');
  if (production && fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = process.env.PORT || 4000;
  connectDB()
    .then(() => {
      const app = createApp();
      app.listen(port, () => {
        console.log(`Server listening on http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
