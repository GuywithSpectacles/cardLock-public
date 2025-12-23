// src/routes/v1/reports/fuelTax.ts

import { Router } from 'express';
import { FuelTaxReportController } from '../../../controllers/reportController/fuelTaxReportController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateFuelTaxReport } from '../../../middleware/reportValidations/fuelTaxValidation.js';
import {
  validateScheduleId,
  validateUpdateSchedule,
} from '../../../middleware/reportValidations/scheduleValidation.js';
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
 * /api/v1/reports/fuel-tax:
 *   get:
 *     summary: Get fuel tax report (immediate or create schedule)
 *     tags: [Fuel Tax Reports]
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
 *         description: Fuel tax report generated successfully
 *       201:
 *         description: Fuel tax schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateFuelTaxReport,
  asyncHandler(FuelTaxReportController.getFuelTaxReport)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules:
 *   get:
 *     summary: Get all fuel tax scheduled reports
 *     tags: [Fuel Tax Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of fuel tax scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(FuelTaxReportController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules/{scheduleId}:
 *   get:
 *     summary: Get single fuel tax scheduled report
 *     tags: [Fuel Tax Reports]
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
 *         description: Fuel tax scheduled report details
 *       404:
 *         description: Schedule not found
 */
router.get(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(FuelTaxReportController.getScheduleById)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules/{scheduleId}:
 *   patch:
 *     summary: Update fuel tax scheduled report
 *     tags: [Fuel Tax Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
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
  asyncHandler(FuelTaxReportController.updateSchedule)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete fuel tax scheduled report
 *     tags: [Fuel Tax Reports]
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
  asyncHandler(FuelTaxReportController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume fuel tax scheduled report
 *     tags: [Fuel Tax Reports]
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
  asyncHandler(FuelTaxReportController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/fuel-tax/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger fuel tax scheduled report
 *     tags: [Fuel Tax Reports]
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
  asyncHandler(FuelTaxReportController.runScheduleNow)
);

export { router as fuelTaxRoutes };