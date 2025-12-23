// src/routes/v1/reports/scheduledReports.ts

import { Router } from 'express';
import { ScheduledReportController } from '../../../controllers/reportController/scheduledReportController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import {
  validateCreateSchedule,
  validateUpdateSchedule,
  validateScheduleId,
} from '../../../middleware/reportValidations/scheduleValidation.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';

 const  router = Router();

// Create authenticator with auth service
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// Apply security headers to all routes
router.use(setSecurityHeaders);

/**
 * @swagger
 * /api/v1/reports/schedules/paginated:
 *   get:
 *     summary: Get paginated scheduled reports for current user
 *     tags: [Scheduled Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: limit
 *         required: true
 *         schema:
 *           type: integer
 *           example: 10
 *     responses:
 *       200:
 *         description: Paginated list of scheduled reports
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/paginated',
  authenticator.authenticate,
  asyncHandler(ScheduledReportController.getPaginatedSchedules)
);

/**
 * @swagger
 * /api/v1/reports/schedules:
 *   post:
 *     summary: Create a new scheduled report
 *     tags: [Scheduled Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reportName
 *               - frequency
 *               - timezone
 *             properties:
 *               reportName:
 *                 type: string
 *                 example: "Weekly Transaction Report"
 *               scheduleEnabled:
 *                 type: boolean
 *                 default: true
 *               frequency:
 *                 type: string
 *                 enum: [daily, weekly, biweekly, monthly, quarterly, yearly]
 *                 example: "weekly"
 *               timezone:
 *                 type: string
 *                 example: "America/Chicago"
 *               weeklyDays:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [sunday, monday, tuesday, wednesday, thursday, friday, saturday]
 *                 example: ["monday", "friday"]
 *               monthlyDay:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 28
 *                 example: 15
 *               quarterlyStartMonth:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 12
 *                 example: 4
 *               quarterlyStartDay:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 28
 *                 example: 1
 *               yearlyMonth:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 12
 *                 example: 1
 *               yearlyDay:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 28
 *                 example: 1
 *               emailAddress:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               filters:
 *                 type: object
 *                 description: Transaction filter options
 *               columns:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Driver Name", "Unit", "Transaction ID"]
 *     responses:
 *       201:
 *         description: Scheduled report created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/',
  authenticator.authenticate,
  validateCreateSchedule,
  asyncHandler(ScheduledReportController.createSchedule)
);

/**
 * @swagger
 * /api/v1/reports/schedules:
 *   get:
 *     summary: Get all scheduled reports for current user
 *     tags: [Scheduled Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of scheduled reports
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/',
  authenticator.authenticate,
  asyncHandler(ScheduledReportController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/schedules/system/status:
 *   get:
 *     summary: Get scheduler system status
 *     tags: [Scheduled Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Scheduler status
 */
router.get(
  '/system/status',
  //authenticator,
  asyncHandler(ScheduledReportController.getSchedulerStatus)
);

/**
 * @swagger
 * /api/v1/reports/schedules/{scheduleId}:
 *   get:
 *     summary: Get scheduled report by ID
 *     tags: [Scheduled Reports]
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
 *         description: Scheduled report details
 *       404:
 *         description: Scheduled report not found
 */
router.get(
  '/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(ScheduledReportController.getScheduleById)
);

/**
 * @swagger
 * /api/v1/reports/schedules/{scheduleId}:
 *   patch:
 *     summary: Update scheduled report
 *     tags: [Scheduled Reports]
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
 *             properties:
 *               reportName:
 *                 type: string
 *               scheduleEnabled:
 *                 type: boolean
 *               frequency:
 *                 type: string
 *               emailAddress:
 *                 type: string
 *     responses:
 *       200:
 *         description: Scheduled report updated
 *       404:
 *         description: Scheduled report not found
 */
router.patch(
  '/:scheduleId',
  authenticator.authenticate,
  validateUpdateSchedule,
  asyncHandler(ScheduledReportController.updateSchedule)
);

/**
 * @swagger
 * /api/v1/reports/schedules/{scheduleId}:
 *   delete:
 *     summary: Delete scheduled report
 *     tags: [Scheduled Reports]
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
 *         description: Scheduled report deleted
 *       404:
 *         description: Scheduled report not found
 */
router.delete(
  '/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(ScheduledReportController.deleteSchedule)
);

/**
 * @swagger
 * /api/v1/reports/schedules/{scheduleId}/run-now:
 *   post:
 *     summary: Manually trigger scheduled report execution
 *     tags: [Scheduled Reports]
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
 *         description: Scheduled report not found
 */
router.post(
  '/:scheduleId/run-now',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(ScheduledReportController.runScheduleNow)
);

/**
 * @swagger
 * /api/v1/reports/schedules/{scheduleId}/toggle:
 *   patch:
 *     summary: Pause or resume scheduled report
 *     tags: [Scheduled Reports]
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
 *         description: Scheduled report toggled
 *       404:
 *         description: Scheduled report not found
 */
router.patch(
  '/:scheduleId/toggle',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(ScheduledReportController.toggleSchedule)
);



export { router as scheduledReportRoutes };