// src/routes/v1/cardManagement/cardLookup.ts
import { Router } from 'express';
import { CardLookupController } from '../../../controllers/cardManagementController/cardLookup.js';
import { createAuthenticator } from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateCardLookupQuery } from '../../../middleware/cardManagementValidations/cardLookupValidation.js';

const router = Router();

// Create authenticator
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// All routes require authentication
router.use(authenticator.authenticate);

// All card management routes are admin-only
router.use(authenticator.requireAdmin);

/**
 * @route GET /api/v1/card-management/cards
 * @desc Search/lookup cards with filters and pagination
 * @access Admin Only
 */
router.get(
  '/',
  validateCardLookupQuery,
  CardLookupController.lookupCards
);

/**
 * @route GET /api/v1/card-management/cards/:cardNumber
 * @desc Get card by card number
 * @access Admin Only
 */
router.get(
  '/:cardNumber',
  CardLookupController.getCardByNumber
);

/**
 * @route GET /api/v1/card-management/cards/driver/:driverId
 * @desc Get all cards for a specific driver
 * @access Admin Only
 */
router.get(
  '/driver/:driverId',
  CardLookupController.getCardsByDriverId
);

/**
 * @route GET /api/v1/card-management/cards/unit/:unit
 * @desc Get all cards for a specific unit
 * @access Admin Only
 */
router.get(
  '/unit/:unit',
  CardLookupController.getCardsByUnit
);

export { router as cardLookupRoutes };