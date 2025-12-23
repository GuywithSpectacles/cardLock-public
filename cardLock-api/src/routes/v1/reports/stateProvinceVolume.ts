// src/routes/v1/reports/stateProvinceVolume.ts

import { Router } from 'express';
import { StateProvinceVolumeController } from '../../../controllers/reportController/stateProvinceVolumeController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateStateProvinceVolumeReport } from '../../../middleware/reportValidations/stateProvinceVolumeValidation.js';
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
 * /api/v1/reports/volume-by-state-province:
 *   get:
 *     summary: Get State/Province Volume Summary report (immediate or create schedule)
 *     tags: [State/Province Volume Reports]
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
 *         name: currency
 *         schema:
 *           type: string
 *           enum: [CAD/Liters, USD/Gallons]
 *           default: CAD/Liters
 *       - in: query
 *         name: productType
 *         schema:
 *           type: string
 *           enum: [All Diesel Products, All Fuel Products, APRO - AUTO PROPANE, ULSD - ULTRA LOW SULFUR DIESEL]
 *           default: All Diesel Products
 *       - in: query
 *         name: contract
 *         schema:
 *           type: string
 *         description: Contract filter (e.g., "8655 - SIGNATURE FUEL DISTRIBUTORS" or "All Contracts")
 *       - in: query
 *         name: viewFormat
 *         schema:
 *           type: string
 *           enum: [PDF, Excel, CSV, Text]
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
 *         description: State/Province Volume report generated successfully
 *       201:
 *         description: State/Province Volume schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateStateProvinceVolumeReport,
  asyncHandler(StateProvinceVolumeController.getStateProvinceVolumeReport)
);

/**
 * @swagger
 * /api/v1/reports/volume-by-state-province/schedules:
 *   get:
 *     summary: Get all State/Province Volume scheduled reports
 *     tags: [State/Province Volume Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of State/Province Volume scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(StateProvinceVolumeController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/volume-by-state-province/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete State/Province Volume scheduled report
 *     tags: [State/Province Volume Reports]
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
  asyncHandler(StateProvinceVolumeController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/volume-by-state-province/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume State/Province Volume scheduled report
 *     tags: [State/Province Volume Reports]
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
  asyncHandler(StateProvinceVolumeController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/volume-by-state-province/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger State/Province Volume scheduled report
 *     tags: [State/Province Volume Reports]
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
  asyncHandler(StateProvinceVolumeController.runScheduleNow)
);

export { router as stateProvinceVolumeRoutes };