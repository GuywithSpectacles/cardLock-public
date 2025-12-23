import { Router } from 'express';
import { AuthController } from '../../controllers/authController.js';
import {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateRefreshToken,
  validateVerifyEmail,
} from '../../middleware/validation.js';
import { createAuthenticator } from '../../middleware/authenticator.js';
import { AuthService } from '../../services/authService/index.js';
import { setSecurityHeaders } from '../../middleware/authenticator.js';

// Create router
const router = Router();

// Create authenticator with auth service
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// Apply security headers to all routes
router.use(setSecurityHeaders);

// Health check (optional authentication)
router.get('/health', authenticator.optionalAuth, AuthController.healthCheck);

/**
 * @swagger
 * tags:
 *   name: Card Lock Integration
 *   description: Integration with external Card Lock SOAP service with automatic session management
 */

// Card Lock Integration Routes (public - no authentication required)
// These routes now use the persistent session management

/**
 * Main WEX login endpoint - returns existing session or creates new one
 */
router.post(
  '/cardlock/login',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000),
  AuthController.cardLockLogin
);

/**
 * Check service and session status
 */
router.get(
  '/cardlock/status',
  authenticator.optionalAuth,
  AuthController.cardLockStatus
);

/**
 * Manual session refresh (useful for monitoring/maintenance)
 */
router.post(
  '/cardlock/session/refresh',
  authenticator.rateLimitSensitive(5, 15 * 60 * 1000),
  AuthController.cardLockRefreshSession
);

/**
 * Invalidate current session
 */
router.post(
  '/cardlock/logout',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000),
  AuthController.cardLockLogout
);

/**
 * Execute WEX operation with session management (example endpoint)
 */
router.post(
  '/cardlock/execute',
  authenticator.rateLimitSensitive(20, 15 * 60 * 1000), // Higher limit for operations
  AuthController.executeWexOperation
);

// Legacy route aliases for backward compatibility
router.post(
  '/soapUi/login',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000),
  AuthController.cardLockLogin
);

router.post(
  '/soapUi/logout',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000),
  AuthController.cardLockLogout
);

router.get(
  '/soapUi/status',
  authenticator.optionalAuth,
  AuthController.cardLockStatus
);

// Add this to your auth routes (src/routes/v1/auth.ts)
router.post('/debug-soap', AuthController.debugSoapLogin);

// Public routes (no authentication required)
router.post(
  '/register',
  authenticator.rateLimitSensitive(5, 15 * 60 * 1000),
  validateRegister,
  AuthController.register as unknown as import('express').RequestHandler
);

router.post('/login', validateLogin, AuthController.login);

router.post(
  '/refresh',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000),
  validateRefreshToken,
  AuthController.refreshToken
);

// Protected routes (authentication required)
router.use(authenticator.authenticate);

router.post('/logout', AuthController.logout);
router.get('/me', AuthController.getCurrentUser);

router.post(
  '/change-password',
  authenticator.rateLimitSensitive(3, 60 * 60 * 1000),
  validateChangePassword,
  AuthController.changePassword
);

router.post('/verify-my-email', AuthController.verifySelfEmail);

// Admin-only routes
router.post(
  '/verify-email/:userId',
  authenticator.requireAdmin,
  validateVerifyEmail,
  AuthController.verifyEmail
);

export default router;