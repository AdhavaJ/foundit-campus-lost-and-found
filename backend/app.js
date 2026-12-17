import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { connectDB } from './config/db.js';
import { serveImage } from './services/imageStorage.js';
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

let databaseConnection;

async function ensureDatabase() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  if (!databaseConnection) {
    databaseConnection = connectDB(process.env.MONGODB_URI).catch((err) => {
      databaseConnection = undefined;
      throw err;
    });
  }
  await databaseConnection;
}

export function createApp({ connectDatabase = false } = {}) {
  const app = express();
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  app.use(cors({ origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('This site is not allowed to access the FoundIt API.'));
  } }));
  app.use(express.json({ limit: '1mb' }));
  if (process.env.VERCEL !== '1') app.use('/uploads', express.static(path.resolve('uploads')));
  if (connectDatabase) app.use(async (req, res, next) => {
    try { await ensureDatabase(); next(); }
    catch (err) { next(err); }
  });
  app.get('/api/health', (req, res) => res.json({ success: true, message: 'FoundIt API is running.' }));
  if (process.env.VERCEL === '1') app.get('/api/images/:id', serveImage);
  app.use('/api/auth', authRoutes);
  app.use('/api/items', itemRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

export default createApp({ connectDatabase: true });
