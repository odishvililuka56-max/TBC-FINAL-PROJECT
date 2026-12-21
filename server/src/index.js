import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/products.routes.js';
import orderRoutes from './routes/orders.routes.js';
import aiRoutes from './routes/ai.routes.js';
import assistantRoutes from './routes/assistant.routes.js';
import userRoutes from './routes/users.routes.js';
import addressRoutes from './routes/address.routes.js';
import { notFound, errorHandler } from './middleware/error.js';
import { connectToShopDatabase } from './utils/database.js';

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim());
if (process.env.NODE_ENV !== 'production') allowedOrigins.push('http://127.0.0.1:5173');
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes(origin)) return cb(null, true); return cb(new Error('CORS origin not allowed')); }, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev', {
  skip: req => req.path.startsWith('/api/auth/reset-password/')
    || req.path.startsWith('/api/addresses/search'),
}));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }), authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/addresses', rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }), addressRoutes);
app.use('/api/ai', rateLimit({ windowMs: 60 * 1000, limit: 15, standardHeaders: 'draft-7', legacyHeaders: false }), aiRoutes);
app.use('/api/assistant', rateLimit({ windowMs: 60 * 1000, limit: 15, standardHeaders: 'draft-7', legacyHeaders: false }), assistantRoutes);
app.get('/api/health', (_req, res) => res.json({ success: true, server: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', databaseName: mongoose.connection.name || null }));
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (!process.env.JWT_SECRET) console.warn('WARNING: JWT_SECRET is missing. Authentication will not work until configured.');
  try {
    await connectToShopDatabase(process.env.MONGODB_URI);
    console.log(`✓ MongoDB connected: ${mongoose.connection.name}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
  }
  app.listen(PORT, () => console.log(`✓ DevShop API listening on http://localhost:${PORT}`));
}
start();
