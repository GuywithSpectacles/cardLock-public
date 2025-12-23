// src/routes/v1/reports/cardNoDriver.ts

import { Router } from 'express';
import { CardNoDriverController } from '../../../controllers/reportController/cardNoDriverController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import {
  validateGetCardsNoDriver,
  validateGetCardsNoDriverPaginated,
  validateCheckCardNumber,
  validateCountCardsNoDriver,
} from '../../../middleware/reportValidations/cardNoDriverValidation.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';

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
 * /api/v1/reports/cards-no-driver:
 *   get:
 *     summary: Get all cards with no driver ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: cardType
 *         schema:
 *           type: string
 *         description: Optional card type filter
 *       - in: query
 *         name: showFullCardNumber
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Show entire card number (default is masked)
 *     responses:
 *       200:
 *         description: Cards retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: string
 *                 count:
 *                   type: integer
 *                 filters:
 *                   type: object
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/',
  validateGetCardsNoDriver,
  asyncHandler(CardNoDriverController.getCardsWithNoDriverId)
);

/**
 * @swagger
 * /api/v1/reports/cards-no-driver/paginated:
 *   get:
 *     summary: Get paginated cards with no driver ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: cardType
 *         schema:
 *           type: string
 *         description: Optional card type filter
 *       - in: query
 *         name: showFullCardNumber
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Show entire card number (default is masked)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *           minimum: 1
 *           maximum: 500
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Paginated cards retrieved successfully
 */
router.get(
  '/paginated',
  validateGetCardsNoDriverPaginated,
  asyncHandler(CardNoDriverController.getCardsWithNoDriverIdPaginated)
);

/**
 * @swagger
 * /api/v1/reports/cards-no-driver/count:
 *   get:
 *     summary: Get count of cards without driver ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: cardType
 *         schema:
 *           type: string
 *         description: Optional card type filter
 *     responses:
 *       200:
 *         description: Count retrieved successfully
 */
router.get(
  '/count',
  validateCountCardsNoDriver,
  asyncHandler(CardNoDriverController.getCountWithoutDriver)
);

/**
 * @swagger
 * /api/v1/reports/cards-no-driver/check/{cardNumber}:
 *   get:
 *     summary: Check if a specific card has no driver ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardNumber
 *         required: true
 *         schema:
 *           type: string
 *         description: Card number to check
 *         example: "7083057500030807531"
 *     responses:
 *       200:
 *         description: Check completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     cardNumber:
 *                       type: string
 *                     hasNoDriverId:
 *                       type: boolean
 *       404:
 *         description: Card not found
 */
router.get(
  '/check/:cardNumber',
  validateCheckCardNumber,
  asyncHandler(CardNoDriverController.checkCardWithoutDriver)
);

export { router as cardNoDriverRoutes };