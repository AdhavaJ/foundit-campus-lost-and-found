import express from 'express';
import cors from 'cors';
import path from 'node:path';
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/uploads', express.static(path.resolve('uploads')));
  app.get('/api/health', (req, res) => res.json({ success: true, message: 'FoundIt API is running.' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/items', itemRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
