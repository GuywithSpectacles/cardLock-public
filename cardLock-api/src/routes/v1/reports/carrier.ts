// src/routes/v1/reports/carrier.ts

import { Router } from 'express';
import { CarrierController } from '../../../controllers/reportController/carrierController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import {
  validateCarrierSearch,
} from '../../../middleware/reportValidations/carrierValidation.js';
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
 * /api/v1/reports/carriers:
 *   get:
 *     summary: Get all carriers (cardholders) - FULL OBJECTS
 *     description: Returns complete carrier objects with name, carrierId, and locationGroups
 *     tags: [Carriers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Carriers retrieved successfully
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
 *                     $ref: '#/components/schemas/CarrierInfo'
 *                 count:
 *                   type: integer
 *             example:
 *               success: true
 *               data:
 *                 - name: "HSK EN CANCAD USAUSD"
 *                   carrierId: "998011"
 *                   locationGroups: false
 *               count: 1
 *       401:
 *         description: Unauthorized
 */
router.get('/', asyncHandler(CarrierController.getCarriers));

/**
 * @swagger
 * /api/v1/reports/carriers/ids:
 *   get:
 *     summary: Get carrier IDs only
 *     description: Returns only an array of carrier ID strings (for dropdown lists)
 *     tags: [Carriers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Carrier IDs retrieved successfully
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
 *                   example: ["998011", "998012", "998013"]
 *                 count:
 *                   type: integer
 */
router.get('/ids', asyncHandler(CarrierController.getCarrierIds));

/**
 * @swagger
 * /api/v1/reports/carriers/names:
 *   get:
 *     summary: Get cardholder names only
 *     description: Returns only an array of cardholder name strings (for dropdown lists)
 *     tags: [Carriers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cardholder names retrieved successfully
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
 *                   example: ["HSK EN CANCAD USAUSD", "JOHN DOE", "JANE SMITH"]
 *                 count:
 *                   type: integer
 */
router.get('/names', asyncHandler(CarrierController.getCardholderNames));

/**
 * @swagger
 * /api/v1/reports/carriers/search:
 *   get:
 *     summary: Search carriers by name (cardholder search)
 *     tags: [Carriers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Search term for carrier/cardholder name
 *         example: "HSK"
 *     responses:
 *       200:
 *         description: Carriers retrieved successfully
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
 *                     $ref: '#/components/schemas/CarrierInfo'
 *                 count:
 *                   type: integer
 *             example: {
 *               success: true,
 *               data: [
 *                 {
 *                   name: "HSK EN CANCAD USAUSD",
 *                   carrierId: "998011",
 *                   locationGroups: false
 *                 }
 *               ],
 *               count: 1
 *             }
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/search',
  validateCarrierSearch,
  asyncHandler(CarrierController.searchCarriers)
);

export { router as carrierRoutes };
