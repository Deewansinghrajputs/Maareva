import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { getPublicSettings } from './controllers/settingsController.js';
import { asyncHandler, sendData } from './utils/api.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { ApiError } from './utils/api.js';

const app = express();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(currentDirectory, '../uploads');
const allowedOrigins = new Set(env.frontendOrigin.split(',').map(value => value.trim()).filter(Boolean));

app.disable('x-powered-by');
app.set('trust proxy', env.nodeEnv === 'production' ? 1 : false);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This request origin is not allowed.'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Idempotency-Key', 'X-Admin-Bootstrap-Token'],
  maxAge: 600,
}));
app.use(express.json({ limit: '32kb', strict: true }));
app.use(cookieParser());
app.use('/uploads', express.static(uploadRoot, { dotfiles: 'deny', index: false, maxAge: env.nodeEnv === 'production' ? '7d' : 0 }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false }));

app.get('/api/health', (_req, res) => sendData(res, { status: 'ok' }));
app.use('/api/admin', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.get('/api/settings/public', asyncHandler(getPublicSettings));
app.use('/api/orders', orderRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
