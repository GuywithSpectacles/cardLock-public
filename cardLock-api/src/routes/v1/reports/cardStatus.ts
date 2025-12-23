// src/routes/v1/reports/cardStatus.ts

import { Router } from 'express';
import { CardStatusReportController } from '../../../controllers/reportController/cardStatusController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateCardStatusReport } from '../../../middleware/reportValidations/cardStatusValidation.js';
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
 * /api/v1/reports/card-status:
 *   get:
 *     summary: Get Card Status report (immediate or create schedule)
 *     tags: [Card Status Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Active, Inactive, Hold, Deleted, Follows, Hold For Fraud]
 *         description: Filter by card status
 *       - in: query
 *         name: viewFormat
 *         schema:
 *           type: string
 *           enum: [PDF, Excel, JSON]
 *           default: Excel
 *         description: Report format
 *       - in: query
 *         name: includeLastUsage
 *         schema:
 *           type: boolean
 *         description: Include date/time of last card usage
 *       - in: query
 *         name: includeSmartFundsBalance
 *         schema:
 *           type: boolean
 *         description: Include SmartFunds balance
 *       - in: query
 *         name: additionalPrompts
 *         schema:
 *           type: string
 *         description: Comma-separated list of additional prompt IDs (Excel only)
 *         example: "BILL,ODOM,UNIT"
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
 *         description: Card Status report generated successfully
 *       201:
 *         description: Card Status schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateCardStatusReport,
  asyncHandler(CardStatusReportController.getCardStatusReport)
);

/**
 * @swagger
 * /api/v1/reports/card-status/schedules:
 *   get:
 *     summary: Get all Card Status scheduled reports
 *     tags: [Card Status Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Card Status scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(CardStatusReportController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/card-status/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete Card Status scheduled report
 *     tags: [Card Status Reports]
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
  asyncHandler(CardStatusReportController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/card-status/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume Card Status scheduled report
 *     tags: [Card Status Reports]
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
  asyncHandler(CardStatusReportController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/card-status/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger Card Status scheduled report
 *     tags: [Card Status Reports]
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
  asyncHandler(CardStatusReportController.runScheduleNow)
);

export { router as cardStatusRoutes };