// src/routes/v1/reports/policy.ts

import { Router } from 'express';
import { PolicyController } from '../../../controllers/reportController/policyController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import {
  validatePolicyNumber,
  validateContractId,
  validatePolicySearch,
} from '../../../middleware/reportValidations/policyValidation.js';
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
 * /api/v1/reports/policies:
 *   get:
 *     summary: Get all policies
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Policies retrieved successfully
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
 *                     $ref: '#/components/schemas/Policy'
 *                 count:
 *                   type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/', asyncHandler(PolicyController.getPolicies));

/**
 * @swagger
 * /api/v1/reports/policies/search:
 *   get:
 *     summary: Search policies by description
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Search term for policy description
 *         example: "Canada"
 *     responses:
 *       200:
 *         description: Policies found
 *       400:
 *         description: Invalid search query
 */
router.get(
  '/search',
  validatePolicySearch,
  asyncHandler(PolicyController.searchPolicies)
);

/**
 * @swagger
 * /api/v1/reports/policies/contract/{contractId}:
 *   get:
 *     summary: Get policies by contract ID
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: contractId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Contract ID
 *         example: 3731
 *     responses:
 *       200:
 *         description: Policies retrieved successfully
 *       404:
 *         description: No policies found for contract
 */
router.get(
  '/contract/:contractId',
  validateContractId,
  asyncHandler(PolicyController.getPoliciesByContract)
);

/**
 * @swagger
 * /api/v1/reports/policies/{policyNumber}:
 *   get:
 *     summary: Get policy by policy number
 *     tags: [Policies]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: policyNumber
 *         required: true
 *         schema:
 *           type: integer
 *         description: Policy number
 *         example: 6
 *     responses:
 *       200:
 *         description: Policy retrieved successfully
 *       404:
 *         description: Policy not found
 */
router.get(
  '/:policyNumber',
  validatePolicyNumber,
  asyncHandler(PolicyController.getPolicyByNumber)
);

export { router as policyRoutes };