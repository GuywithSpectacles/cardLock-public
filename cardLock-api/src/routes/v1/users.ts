// src/routes/v1/users.js
import { Router } from 'express';
import { UserController } from '../../controllers/userController.js';
import {
  validateUpdateUser,
  validateUserParams,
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

/**
 * @swagger
 * tags:
 *   name: User Management
 *   description: User management endpoints
 */

// All routes require authentication
router.use(authenticator.authenticate);

// Health check for user service (optional authentication)
router.get('/health', authenticator.optionalAuth, UserController.healthCheck);

// User routes (authenticated users can access their own data)
router.get('/me', UserController.getMyProfile);

router.put(
  '/me',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000), // 10 attempts per 15 minutes
  validateUpdateUser,
  UserController.updateMyProfile
);

router.delete(
  '/me',
  authenticator.rateLimitSensitive(3, 60 * 60 * 1000), // 3 attempts per hour
  UserController.deleteMyAccount
);

// Paginated users route (admin only)
router.get(
  '/paginated',
  //authenticator.rateLimitSensitive(50, 15 * 60 * 1000), // 5 attempts per 15 minutes
  authenticator.requireAdmin,
  UserController.getUsersWithPagination
);

// Self or admin routes (users can access their own data, admins can access any user's data)
router.get(
  '/:id',
  validateUserParams,
  authenticator.requireSelfOrAdmin,
  UserController.getUserById
);

router.put(
  '/:id',
  //authenticator.rateLimitSensitive(10, 15 * 60 * 1000), // 10 attempts per 15 minutes
  validateUserParams,
  validateUpdateUser,
  authenticator.requireAdmin,
  UserController.updateUser
);

// Admin-only routes
router.get('/', authenticator.requireAdmin, UserController.getUsers);

router.delete(
  '/:id',
  authenticator.rateLimitSensitive(5, 60 * 60 * 1000), // 5 attempts per hour
  validateUserParams,
  authenticator.requireAdmin,
  UserController.deleteUser
);

router.post(
  '/:id/activate',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000), // 10 attempts per 15 minutes
  validateUserParams,
  authenticator.requireAdmin,
  UserController.activateUser
);

router.post(
  '/:id/deactivate',
  authenticator.rateLimitSensitive(10, 15 * 60 * 1000), // 10 attempts per 15 minutes
  validateUserParams,
  authenticator.requireAdmin,
  UserController.deactivateUser
);

// Admin user management routes
router.post(
  '/:id/reset-password',
  authenticator.rateLimitSensitive(3, 60 * 60 * 1000), // 3 attempts per hour
  validateUserParams,
  authenticator.requireAdmin,
  UserController.resetUserPassword
);

router.post(
  '/:id/verify-email',
  authenticator.rateLimitSensitive(5, 15 * 60 * 1000), // 5 attempts per 15 minutes
  validateUserParams,
  authenticator.requireAdmin,
  UserController.verifyUserEmail
);

// Statistics and export routes (admin only)
router.get('/stats', authenticator.requireAdmin, UserController.getUserStats);

// console.log('USER ROUTES:');
// router.stack.forEach(layer => {
//   if (layer.route) console.log('  ', layer.route.path);
// });

export default router;
