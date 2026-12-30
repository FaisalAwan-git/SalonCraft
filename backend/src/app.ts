import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/errorHandler';
import { connectDatabase, disconnectDatabase, prisma } from './config/database';

// Route imports
import authRoutes          from './modules/auth/auth.routes';
import salonsRoutes        from './modules/salons/salons.routes';
import servicesRoutes      from './modules/services/services.routes';
import appointmentsRoutes  from './modules/appointments/appointments.routes';
import staffRoutes         from './modules/staff/staff.routes';
import analyticsRoutes     from './modules/analytics/analytics.routes';
import aiRoutes            from './modules/ai/ai.routes';
import commissionsRoutes   from './modules/commissions/commissions.routes';
import paymentsRoutes      from './modules/payments/payments.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import reviewsRoutes       from './modules/reviews/reviews.routes';
import adminRoutes         from './modules/admin/admin.routes';

const app = express();

// Trust Vercel / reverse proxy headers (required for express-rate-limit)
app.set('trust proxy', 1);

// ===========================
// Security Middleware
// ===========================
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
      scriptSrc: ["'self'"],
    },
  },
}));

// CORS configuration (supports comma-separated origins, strips trailing slashes)
const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no Origin header (health checks, curl, mobile apps)
    if (!origin) return callback(null, true);
    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ===========================
// General Middleware
// ===========================
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ===========================
// Health Check
// ===========================
app.get('/health', async (_req, res) => {
  let database = 'connected';
  let dbCode: string | undefined;
  try {
    await prisma.$queryRaw`SELECT 1`;
    await prisma.user.count();
  } catch (err: unknown) {
    database = 'error';
    if (err && typeof err === 'object' && 'code' in err && typeof (err as { code: unknown }).code === 'string') {
      dbCode = (err as { code: string }).code;
    } else if (err instanceof Error) {
      dbCode = err.name;
    }
  }
  res.status(200).json({
    success: true,
    message: 'SalonCraft API is running',
    version: env.API_VERSION,
    environment: env.NODE_ENV,
    database,
    ...(dbCode ? { dbCode } : {}),
    timestamp: new Date().toISOString(),
  });
});

// ===========================
// API Routes
// ===========================
const apiPrefix = `/api/${env.API_VERSION}`;

// Core routes
app.use(`${apiPrefix}/auth`,                           authRoutes);
app.use(`${apiPrefix}/salons`,                         salonsRoutes);
app.use(`${apiPrefix}/salons/:salonId/services`,       servicesRoutes);
app.use(`${apiPrefix}/salons/:salonId/staff`,          staffRoutes);
app.use(`${apiPrefix}/salons/:salonId/analytics`,      analyticsRoutes);
app.use(`${apiPrefix}/salons/:salonId/commissions`,    commissionsRoutes);
app.use(`${apiPrefix}/salons/:salonId/payments`,       paymentsRoutes);
app.use(`${apiPrefix}/salons/:salonId/reviews`,        reviewsRoutes);
app.use(`${apiPrefix}/appointments`,                   appointmentsRoutes);
app.use(`${apiPrefix}/notifications`,                  notificationsRoutes);
app.use(`${apiPrefix}/ai`,                             aiRoutes);
app.use(`${apiPrefix}/admin`,                          adminRoutes);

// ===========================
// Error Handling
// ===========================
app.use(notFoundHandler);
app.use(errorHandler);

// ===========================
// Server Start
// ===========================
const PORT = env.PORT;
const server = createServer(app);

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other server or set PORT in backend/.env.`);
  } else {
    console.error('Server failed to start:', error);
  }
  process.exit(1);
});

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    server.listen(PORT, () => {
      console.log(`
  ╔═══════════════════════════════════════╗
  ║        SalonCraft API Server          ║
  ║  Port: ${PORT}                           ║
  ║  Mode: ${env.NODE_ENV.padEnd(29)}║
  ║  API:  /api/${env.API_VERSION}                        ║
  ╚═══════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  void startServer();

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    });
  }
}

export default app;
