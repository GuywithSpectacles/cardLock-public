// src/routes/v1/index.ts
import { Router } from 'express';
import authRoutes from './auth.js';
import userRoutes from './users.js';
import { transactionRoutes } from './reports/transaction.js';
import { scheduledReportRoutes } from './reports/scheduledReports.js';
import { policyRoutes } from './reports/policy.js';
import { cardNoDriverRoutes } from './reports/cardNoDriver.js';
import { carrierRoutes } from './reports/carrier.js';
import { fuelTaxRoutes } from './reports/fuelTax.js';
import { dealerTransactionRoutes } from './reports/dealerTransaction.js';
import { inclusiveCanadianFuelTaxRoutes } from './reports/inclusiveCanadianFuelTax.js'; 
import { rejectTransactionRoutes } from './reports/rejectTransaction.js';
import { fixedCardExportRoutes } from './reports/fixedCardExport.js';
import { stateProvinceVolumeRoutes } from './reports/stateProvinceVolume.js';
import { cardStatusRoutes } from './reports/cardStatus.js';
import { externalReportRoutes } from './reports/externalReport.js';
import { dailyPricingRoutes } from './dailyPricing.js';
import { cardLookupRoutes } from './cardManagement/cardLookup.js';
import { EditCardRouter } from './cardManagement/editCard.js';

const router = Router();

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: Enter JWT token
 *     cookieAuth:
 *       type: apiKey
 *       in: cookie
 *       name: auth_token
 *       description: Authentication via HTTP-only cookie
 */

// Mount route modules
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/daily-pricing', dailyPricingRoutes);
router.use('/reports/transactions', transactionRoutes);
router.use('/reports/schedules', scheduledReportRoutes);
router.use('/reports/policies', policyRoutes);
router.use('/reports/cards-without-driverID', cardNoDriverRoutes);
router.use('/reports/carriers', carrierRoutes);
router.use('/reports/fuel-tax', fuelTaxRoutes);
router.use('/reports/dealer-transaction', dealerTransactionRoutes);
router.use('/reports/inclusive-canadian-fuel-tax', inclusiveCanadianFuelTaxRoutes);
router.use('/reports/reject-transaction', rejectTransactionRoutes);
router.use('/reports/fixed-card-export', fixedCardExportRoutes);
router.use('/reports/volume-by-state-province', stateProvinceVolumeRoutes);
router.use('/reports/card-status', cardStatusRoutes);
router.use('/reports/external-report', externalReportRoutes);
router.use('/card-management/cards', cardLookupRoutes);
router.use('/card-management/edit-card', EditCardRouter);

// Root endpoint for API version
/**
 * @swagger
 * /:
 *   get:
 *     summary: API version info
 *     description: Get information about the API version and available endpoints
 *     tags: [General]
 *     responses:
 *       200:
 *         description: API information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: CardLock API v1
 *                 version:
 *                   type: string
 *                   example: 1.0.0
 *                 endpoints:
 *                   type: object
 *                   properties:
 *                     auth:
 *                       type: string
 *                       example: /api/v1/auth
 *                     users:
 *                       type: string
 *                       example: /api/v1/users
 */
router.get('/', (req, res) => {
  res.json({
    message: 'CardLock API v1',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
    },
  });
});

export { router };