// src/routes/v1/reports/dealerTransaction.ts

import { Router } from 'express';
import { DealerTransactionReportController } from '../../../controllers/reportController/dealerTransactionController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateDealerTransactionReport } from '../../../middleware/reportValidations/dealerTransactionValidation.js';
import { validateScheduleId } from '../../../middleware/reportValidations/scheduleValidation.js';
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
 * /api/v1/reports/dealer-transaction:
 *   get:
 *     summary: Get Dealer Transaction report (immediate or create schedule)
 *     tags: [Dealer Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date (required for immediate generation)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date (required for immediate generation)
 *       - in: query
 *         name: showFullCardNumber
 *         schema:
 *           type: boolean
 *           default: false
 *       - in: query
 *         name: currency
 *         schema:
 *           type: string
 *           enum: [CAD, USD, MXN, MULTI]
 *           default: CAD
 *       - in: query
 *         name: contract
 *         schema:
 *           type: string
 *         description: Contract filter (e.g., "8655 - SIGNATURE FUEL DISTRIBUTORS")
 *       - in: query
 *         name: policy
 *         schema:
 *           type: string
 *       - in: query
 *         name: cardNumber
 *         schema:
 *           type: string
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *       - in: query
 *         name: unit
 *         schema:
 *           type: string
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *           enum: [United States, Canada]
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [transactionDate, posDate, cardNumber]
 *           default: transactionDate
 *       - in: query
 *         name: viewFormat
 *         schema:
 *           type: string
 *           enum: [CSV, Excel]
 *           default: Excel
 *       - in: query
 *         name: reportName
 *         schema:
 *           type: string
 *         description: Report name (for scheduling)
 *       - in: query
 *         name: frequency
 *         schema:
 *           type: string
 *           enum: [daily, weekly, biweekly, monthly, quarterly, yearly]
 *         description: Schedule frequency (for scheduling)
 *     responses:
 *       200:
 *         description: Dealer Transaction report generated successfully
 *       201:
 *         description: Dealer Transaction schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateDealerTransactionReport,
  asyncHandler(DealerTransactionReportController.getDealerTransactionReport)
);

/**
 * @swagger
 * /api/v1/reports/dealer-transaction/schedules:
 *   get:
 *     summary: Get all Dealer Transaction scheduled reports
 *     tags: [Dealer Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Dealer Transaction scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(DealerTransactionReportController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/dealer-transaction/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete Dealer Transaction scheduled report
 *     tags: [Dealer Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Schedule deleted successfully
 *       404:
 *         description: Schedule not found
 */
router.delete(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(DealerTransactionReportController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/dealer-transaction/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume Dealer Transaction scheduled report
 *     tags: [Dealer Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Schedule toggled successfully
 *       404:
 *         description: Schedule not found
 */
router.patch(
  '/schedules/:scheduleId/toggle',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(DealerTransactionReportController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/dealer-transaction/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger Dealer Transaction scheduled report
 *     tags: [Dealer Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Report execution triggered
 *       404:
 *         description: Schedule not found
 */
router.post(
  '/schedules/:scheduleId/run-now',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(DealerTransactionReportController.runScheduleNow)
);

export { router as dealerTransactionRoutes };