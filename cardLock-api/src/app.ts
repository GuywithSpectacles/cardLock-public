// src/app.ts
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';
import { applySecurity } from './middleware/security.js';
import { errorHandler } from './middleware/errorHandler.js';
import { router as routes } from './routes/v1/index.js';
import { logger } from './config/logger.js';
import { WexSessionScheduler } from './services/soapService/sessionScheduler.js';
import { S3Service } from './utils/s3Service.js';
import { EmailService } from './utils/emailService.js';
import { ReportScheduler } from './utils/reportScheduler.js';

const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001',
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 200,
};

// Middleware
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security middleware
app.use(applySecurity);

// Health check endpoint with WEX session status
app.get('/health', (req, res) => {
  const schedulerStatus = WexSessionScheduler.getSchedulerStatus();
  const reportSchedulerStatus = ReportScheduler.getStatus();

  res.status(200).json({
    status: 'OK',
    service: 'CardLock API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    services: {
      wexScheduler: {
        running: schedulerStatus.isRunning,
        checkInterval: `${schedulerStatus.checkInterval / 1000 / 60} minutes`,
      },
      reportScheduler: {
        initialized: reportSchedulerStatus.isInitialized,
        activeJobs: reportSchedulerStatus.activeJobs,
      },
      s3: {
        configured: S3Service.isConfigured(),
      },
      email: {
        configured: EmailService.isConfigured(),
      },
    },
  });
});

// API routes
app.use('/api/v1', routes);

// Swagger documentation
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'CardLock API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
    },
  })
);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to CardLock API',
    version: '1.0.0',
    documentation: '/api-docs',
    health: '/health',
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      transactions: '/api/v1/reports/transactions',
      scheduledReports: '/api/v1/reports/schedules',
      wexIntegration: {
        login: '/api/v1/auth/cardlock/login',
        status: '/api/v1/auth/cardlock/status',
        refresh: '/api/v1/auth/cardlock/session/refresh',
      },
    },
  });
});

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Graceful shutdown handler
const gracefulShutdown = (signal: string) => {
  logger.info(`Received ${signal}, starting graceful shutdown`);

  // Stop WEX session scheduler
  WexSessionScheduler.stopScheduler();

  // Stop report scheduler
  ReportScheduler.stopAllJobs();

  // Close server
  process.exit(0);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server and initialize services
app.listen(PORT, async () => {
  logger.info(`CardLock Server running on port ${PORT}`);
  logger.info(
    `API Documentation available at http://localhost:${PORT}/api-docs`
  );
  logger.info(`Health check available at http://localhost:${PORT}/health`);
  logger.info(`CardLock API v1.0.0 ready to serve requests`);

  // Start WEX session background scheduler
  try {
    WexSessionScheduler.startScheduler();
    logger.info('WEX session scheduler started successfully');
  } catch (error) {
    logger.error('Failed to start WEX session scheduler:', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  try {
    S3Service.initialize();
    logger.info('S3 Service initialized');
  } catch (error) {
    logger.error('Failed to initialize S3 Service:', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  try {
    await ReportScheduler.initialize();
    logger.info('Report Scheduler initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize Report Scheduler:', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default app;
