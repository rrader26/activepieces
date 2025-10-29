import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { Queue } from 'bullmq';
import Redis from 'ioredis';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import flowRoutes from './routes/flows';
import paymentRoutes from './routes/payments';
import analyticsRoutes from './routes/analytics';

// Import services
import { ActivepiecesAdapter } from './adapters/activepieces-adapter';
import { PaymentService } from './services/payment-service';
import { UsageTrackingService } from './services/usage-tracking-service';
import { logger } from './utils/logger';

// Import middleware
import { authenticate, optionalAuth, corsOptions, requestLogger, errorHandler, notFoundHandler } from './middleware/auth';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize database
export const prisma = new PrismaClient();

// Initialize Redis
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Initialize queues
const executionQueue = new Queue('flow-execution', { connection: redis });
const paymentQueue = new Queue('payment-processing', { connection: redis });

// Initialize services
const activepiecesAdapter = new ActivepiecesAdapter(
  process.env.ACTIVEPIECES_API_URL || 'http://localhost:8080'
);
const paymentService = new PaymentService();
const usageTrackingService = new UsageTrackingService(prisma);

// Setup Bull Board for queue monitoring
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [
    new BullAdapter(executionQueue),
    new BullAdapter(paymentQueue),
  ],
  serverAdapter,
});

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('combined'));
app.use(requestLogger);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/frontend/index.html');
});

// Serve static files
app.use(express.static(__dirname + '/frontend'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authenticate, userRoutes);
app.use('/api/flows', optionalAuth, flowRoutes);
app.use('/api/payments', authenticate, paymentRoutes);
app.use('/api/analytics', authenticate, analyticsRoutes);

// Queue monitoring
app.use('/admin/queues', serverAdapter.getRouter());

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use(notFoundHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  logger.info(`🚀 Flow Marketplace API running on port ${PORT}`);
  logger.info(`📊 Queue monitoring available at http://localhost:${PORT}/admin/queues`);
});

export { activepiecesAdapter, paymentService, usageTrackingService, executionQueue, paymentQueue };

