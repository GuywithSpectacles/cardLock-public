// src/routes/v1/reports/externalReport.ts

import { Router } from 'express';
import { ExternalReportController } from '../../../controllers/reportController/externalReportController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import {
  validateExternalReport,
  validateReportId,
} from '../../../middleware/reportValidations/externalReportValidation.js';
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
 * /api/v1/reports/external-report:
 *   get:
 *     summary: Generate External Pricing Report (Immediate-Saved)
 *     tags: [External Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for transaction range
 *         example: "2025-01-01T00:00:00.000Z"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for transaction range
 *         example: "2025-01-31T23:59:59.000Z"
 *       - in: query
 *         name: viewFormat
 *         schema:
 *           type: string
 *           enum: [CSV, PDF]
 *           default: CSV
 *         description: Report format
 *       - in: query
 *         name: reportName
 *         schema:
 *           type: string
 *         description: Custom report name
 *         example: "External Pricing Report January 2025"
 *     responses:
 *       201:
 *         description: External Pricing Report generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "External Pricing Report generated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     reportName:
 *                       type: string
 *                     viewFormat:
 *                       type: string
 *                     s3Key:
 *                       type: string
 *                     s3Url:
 *                       type: string
 *                     filename:
 *                       type: string
 *                     totalRecords:
 *                       type: number
 *                     effectiveDate:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *       400:
 *         description: Validation error
 *       404:
 *         description: No transactions found
 */
router.get(
  '/',
  authenticator.authenticate,
  validateExternalReport,
  asyncHandler(ExternalReportController.getExternalReport)
);

/**
 * @swagger
 * /api/v1/reports/external-report/history:
 *   get:
 *     summary: Get all saved External Pricing Reports
 *     tags: [External Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of saved External Reports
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
 *                     type: object
 *                 count:
 *                   type: number
 */
router.get(
  '/history',
  authenticator.authenticate,
  asyncHandler(ExternalReportController.getReportHistory)
);

/**
 * @swagger
 * /api/v1/reports/external-report/{reportId}:
 *   delete:
 *     summary: Delete a saved External Pricing Report
 *     tags: [External Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Report ID to delete
 *     responses:
 *       200:
 *         description: Report deleted successfully
 *       404:
 *         description: Report not found
 */
router.delete(
  '/:reportId',
  authenticator.authenticate,
  validateReportId,
  asyncHandler(ExternalReportController.deleteReport)
);

export { router as externalReportRoutes };