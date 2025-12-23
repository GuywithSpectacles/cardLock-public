// src/routes/v1/reports/fixedCardExport.ts

import { Router } from 'express';
import { FixedCardReportController } from '../../../controllers/reportController/fixedCardController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateFixedCardReport } from '../../../middleware/reportValidations/fixedCardValidation.js';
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
 * /api/v1/reports/fixed-card-export:
 *   get:
 *     summary: Get Fixed Card Export report (immediate or create schedule)
 *     tags: [Fixed Card Export Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: createdSince
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Get cards created since this date (required for immediate generation)
 *         example: "2024-01-01T00:00:00.000Z"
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
 *         description: Fixed Card Export report generated successfully
 *       201:
 *         description: Fixed Card Export schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateFixedCardReport,
  asyncHandler(FixedCardReportController.getFixedCardReport)
);

/**
 * @swagger
 * /api/v1/reports/fixed-card-export/schedules:
 *   get:
 *     summary: Get all Fixed Card Export scheduled reports
 *     tags: [Fixed Card Export Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Fixed Card Export scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(FixedCardReportController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/fixed-card-export/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete Fixed Card Export scheduled report
 *     tags: [Fixed Card Export Reports]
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
  asyncHandler(FixedCardReportController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/fixed-card-export/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume Fixed Card Export scheduled report
 *     tags: [Fixed Card Export Reports]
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
  asyncHandler(FixedCardReportController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/fixed-card-export/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger Fixed Card Export scheduled report
 *     tags: [Fixed Card Export Reports]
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
  asyncHandler(FixedCardReportController.runScheduleNow)
);

export { router as fixedCardExportRoutes };