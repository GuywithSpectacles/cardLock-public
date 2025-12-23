// src/routes/v1/reports/rejectTransaction.ts

import { Router } from 'express';
import { RejectTransactionController } from '../../../controllers/reportController/rejectTransactionController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateRejectTransactionReport } from '../../../middleware/reportValidations/rejectTransactionValidation.js';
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
 * /api/v1/reports/reject-transaction:
 *   get:
 *     summary: Get Reject Transaction report (immediate or create schedule)
 *     tags: [Reject Transaction Reports]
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
 *         name: cardNumber
 *         schema:
 *           type: string
 *         description: Filter by card number
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *         description: Filter by location ID
 *       - in: query
 *         name: invoice
 *         schema:
 *           type: string
 *         description: Filter by invoice
 *       - in: query
 *         name: policyNumber
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 99
 *         description: Filter by policy number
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
 *         description: Reject Transaction report generated successfully
 *       201:
 *         description: Reject Transaction schedule created successfully
 */
router.get(
  '/',
  authenticator.authenticate,
  validateRejectTransactionReport,
  asyncHandler(RejectTransactionController.getRejectTransactionReport)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules:
 *   get:
 *     summary: Get all Reject Transaction scheduled reports
 *     tags: [Reject Transaction Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of Reject Transaction scheduled reports
 */
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(RejectTransactionController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules/{scheduleId}:
 *   get:
 *     summary: Get single Reject Transaction scheduled report
 *     tags: [Reject Transaction Reports]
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
 *         description: Reject Transaction scheduled report details
 *       404:
 *         description: Schedule not found
 */
router.get(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(RejectTransactionController.getScheduleById)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules/{scheduleId}:
 *   patch:
 *     summary: Update Reject Transaction scheduled report
 *     tags: [Reject Transaction Reports]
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
  asyncHandler(RejectTransactionController.updateSchedule)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete Reject Transaction scheduled report
 *     tags: [Reject Transaction Reports]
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
  asyncHandler(RejectTransactionController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause/Resume Reject Transaction scheduled report
 *     tags: [Reject Transaction Reports]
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
  asyncHandler(RejectTransactionController.toggleSchedule)
);

/**
 * @swagger
 * /api/v1/reports/reject-transaction/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger Reject Transaction scheduled report
 *     tags: [Reject Transaction Reports]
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
  asyncHandler(RejectTransactionController.runScheduleNow)
);

export { router as rejectTransactionRoutes };