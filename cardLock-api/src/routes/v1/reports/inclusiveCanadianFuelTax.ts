// src/routes/v1/reports/inclusiveCanadianFuelTax.ts

import { Router } from 'express';
import { InclusiveCanadianFuelTaxController } from '../../../controllers/reportController/inclusiveCanadianFuelTaxController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateInclusiveCanadianFuelTaxReport } from '../../../middleware/reportValidations/inclusiveCanadianFuelTaxValidation.js';
import {
  validateScheduleId,
  validateUpdateSchedule,
} from '../../../middleware/reportValidations/scheduleValidation.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';

const router = Router();

// Create authenticator
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// Apply security headers
router.use(setSecurityHeaders);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax:
 *   get:
 *     summary: Get Inclusive Canadian Fuel Tax report (immediate or create schedule)
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
 *         name: productType
 *         schema:
 *           type: string
 *           default: All Diesel Products
 *         description: Product type filter
 *       - in: query
 *         name: contract
 *         schema:
 *           type: string
 *         description: Contract filter
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *           default: ALL
 *         description: Canadian province/state filter
 *       - in: query
 *         name: viewFormat
 *         schema:
 *           type: string
 *           enum: [PDF, CSV, Excel, Text]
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
 *         description: Inclusive Canadian Fuel Tax report generated successfully
 *       201:
 *         description: Inclusive Canadian Fuel Tax schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateInclusiveCanadianFuelTaxReport,
  asyncHandler(InclusiveCanadianFuelTaxController.getInclusiveCanadianFuelTaxReport)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules:
 *   get:
 *     summary: Get all Inclusive Canadian Fuel Tax scheduled reports
 *     tags: [Inclusive Canadian Fuel Tax Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Inclusive Canadian Fuel Tax scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(InclusiveCanadianFuelTaxController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules/{scheduleId}:
 *   get:
 *     summary: Get single Inclusive Canadian Fuel Tax scheduled report
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
 *         description: Inclusive Canadian Fuel Tax scheduled report details
 *       404:
 *         description: Schedule not found
 */
router.get(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(InclusiveCanadianFuelTaxController.getScheduleById)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules/{scheduleId}:
 *   patch:
 *     summary: Update Inclusive Canadian Fuel Tax scheduled report
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
 *         description: Schedule updated successfully
 *       404:
 *         description: Schedule not found
 */
router.patch(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateUpdateSchedule,
  asyncHandler(InclusiveCanadianFuelTaxController.updateSchedule)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete Inclusive Canadian Fuel Tax scheduled report
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
  asyncHandler(InclusiveCanadianFuelTaxController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume Inclusive Canadian Fuel Tax scheduled report
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
  asyncHandler(InclusiveCanadianFuelTaxController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/inclusive-canadian-fuel-tax/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger Inclusive Canadian Fuel Tax scheduled report
 *     tags: [Inclusive Canadian Fuel Tax Reports]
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
  asyncHandler(InclusiveCanadianFuelTaxController.runScheduleNow)
);

export { router as inclusiveCanadianFuelTaxRoutes };