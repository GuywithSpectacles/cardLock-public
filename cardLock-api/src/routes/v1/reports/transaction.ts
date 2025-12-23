// src/routes/v1/reports/transaction.ts

import { Router } from 'express';
import { TransactionController } from '../../../controllers/reportController/transactionController.js';
import {
  createAuthenticator,
  setSecurityHeaders,
} from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';

import {
  validateTransactionDateRange,
  validateTransactionMonth,
  validateTransactionCard,
  validateTransactionLocation,
  validateTransactionById,
  validateTransactionExcelFormat,
} from '../../../middleware/reportValidations/transactionValidation.js';
import { asyncHandler } from './../../..//utils/asyncHandler.js';
import { validateScheduleId } from '../../../middleware/reportValidations/scheduleValidation.js';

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
 * /api/v1/reports/transactions:
 *   get:
 *     summary: Get transactions by date range with optional filters
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date (ISO 8601 format with timezone)
 *         example: "2025-09-14T00:00:00-05:00"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date (ISO 8601 format with timezone)
 *         example: "2025-10-13T23:59:59-05:00"
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Transactions retrieved successfully
 *       400:
 *         description: Invalid date range
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/',
  validateTransactionDateRange,
  asyncHandler(TransactionController.getTransactions)
);

/**
 * @swagger
 * /api/v1/reports/transactions/excel-format:
 *   get:
 *     summary: Get transactions in Excel column format
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2025-09-14T00:00:00-05:00"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2025-10-13T23:59:59-05:00"
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Transactions in Excel format retrieved successfully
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
 *                     properties:
 *                       driverName:
 *                         type: string
 *                       unit:
 *                         type: string
 *                       transactionId:
 *                         type: string
 *                       transactionTime:
 *                         type: string
 *                       cardNumber:
 *                         type: string
 *                       transactionDate:
 *                         type: string
 *                       locationName:
 *                         type: string
 *                       locationCity:
 *                         type: string
 *                       locationState:
 *                         type: string
 *                       productCode:
 *                         type: string
 *                       pricePerUnit:
 *                         type: number
 *                       quantity:
 *                         type: number
 *                       pstAmount:
 *                         type: number
 *                       totalExGst:
 *                         type: number
 *                       gstAmount:
 *                         type: number
 *                       hstAmount:
 *                         type: number
 *                       qstAmount:
 *                         type: number
 *                       amount:
 *                         type: number
 *                 count:
 *                   type: integer
 *                 format:
 *                   type: string
 *                 columns:
 *                   type: array
 *                   items:
 *                     type: string
 *                 filters:
 *                   type: object
 */
router.get(
  '/excel-format',
  authenticator.authenticate,
  validateTransactionExcelFormat,
  asyncHandler(TransactionController.getTransactionsExcelFormat)
);

/**
 * @swagger
 * /api/v1/reports/transactions/excel-format:
 *   get:
 *     summary: Get transactions in Excel column format
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2025-09-14T00:00:00-05:00"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2025-10-13T23:59:59-05:00"
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Transactions in Excel format retrieved successfully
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
 *                     properties:
 *                       driverName:
 *                         type: string
 *                       unit:
 *                         type: string
 *                       transactionId:
 *                         type: string
 *                       transactionTime:
 *                         type: string
 *                       cardNumber:
 *                         type: string
 *                       transactionDate:
 *                         type: string
 *                       locationName:
 *                         type: string
 *                       locationCity:
 *                         type: string
 *                       locationState:
 *                         type: string
 *                       productCode:
 *                         type: string
 *                       pricePerUnit:
 *                         type: number
 *                       quantity:
 *                         type: number
 *                       pstAmount:
 *                         type: number
 *                       totalExGst:
 *                         type: number
 *                       gstAmount:
 *                         type: number
 *                       hstAmount:
 *                         type: number
 *                       qstAmount:
 *                         type: number
 *                       amount:
 *                         type: number
 *                 count:
 *                   type: integer
 *                 format:
 *                   type: string
 *                 columns:
 *                   type: array
 *                   items:
 *                     type: string
 *                 filters:
 *                   type: object
 */
router.get(
  '/excel-format-scheduled',
  authenticator.authenticate,
  asyncHandler(TransactionController.getTransactionsExcelFormat)
);

/**
 * @swagger
 * /api/v1/reports/transactions/summary:
 *   get:
 *     summary: Get transactions with summary statistics
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Transaction summary retrieved successfully
 */
router.get(
  '/summary',
  validateTransactionDateRange,
  asyncHandler(TransactionController.getTransactionsWithSummary)
);

/**
 * @swagger
 * /api/v1/reports/transactions/today:
 *   get:
 *     summary: Get today's transactions
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Today's transactions retrieved successfully
 */
router.get('/today', asyncHandler(TransactionController.getTodayTransactions));

/**
 * @swagger
 * /api/v1/reports/transactions/month/{year}/{month}:
 *   get:
 *     summary: Get transactions for a specific month
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *         description: Year (e.g., 2025)
 *       - in: path
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month (1-12)
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Monthly transactions retrieved successfully
 */
router.get(
  '/month/:year/:month',
  validateTransactionMonth,
  asyncHandler(TransactionController.getMonthTransactions)
);

/**
 * @swagger
 * /api/v1/reports/transactions/card/{cardNumber}:
 *   get:
 *     summary: Get transactions by card number
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardNumber
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Card transactions retrieved successfully
 */
router.get(
  '/card/:cardNumber',
  validateTransactionCard,
  asyncHandler(TransactionController.getTransactionsByCard)
);

/**
 * @swagger
 * /api/v1/reports/transactions/location/{locationId}:
 *   get:
 *     summary: Get transactions by location
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Location transactions retrieved successfully
 */
router.get(
  '/location/:locationId',
  validateTransactionLocation,
  asyncHandler(TransactionController.getTransactionsByLocation)
);

/**
 * @swagger
 * /api/v1/reports/transactions/grouped:
 *   get:
 *     summary: Get transactions grouped by date
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Grouped transactions retrieved successfully
 */
router.get(
  '/grouped',
  validateTransactionDateRange,
  asyncHandler(TransactionController.getTransactionsGroupedByDate)
);

/**
 * @swagger
 * /api/v1/reports/transactions/fuel-stats:
 *   get:
 *     summary: Get fuel consumption statistics
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: Fuel statistics retrieved successfully
 */
router.get(
  '/fuel-stats',
  validateTransactionDateRange,
  asyncHandler(TransactionController.getFuelStatistics)
);

/**
 * @swagger
 * /api/v1/reports/transactions/export/csv:
 *   get:
 *     summary: Export transactions to CSV
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *       - $ref: '#/components/parameters/showOnlyNegative'
 *       - $ref: '#/components/parameters/currency'
 *     responses:
 *       200:
 *         description: CSV file downloaded successfully
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get(
  '/export/csv',
  validateTransactionDateRange,
  asyncHandler(TransactionController.exportTransactionsCSV)
);

// List schedules
router.get(
  '/schedules',
  authenticator.authenticate,
  asyncHandler(TransactionController.getSchedules)
);

/**
 * @swagger
 * /api/v1/reports/transactions/{transactionId}:
 *   get:
 *     summary: Get transaction by ID
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: transactionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *       - $ref: '#/components/parameters/showFullCardNumber'
 *     responses:
 *       200:
 *         description: Transaction retrieved successfully
 *       404:
 *         description: Transaction not found
 */
router.get(
  '/:transactionId',
  validateTransactionById,
  asyncHandler(TransactionController.getTransactionById)
);

// Delete schedule
router.delete(
  '/schedules/:scheduleId',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(TransactionController.deleteSchedule)
);

// Trigger now
router.post(
  '/schedules/:scheduleId/run-now',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(TransactionController.runScheduleNow)
);

// Toggle
router.patch(
  '/schedules/:scheduleId/toggle',
  authenticator.authenticate,
  validateScheduleId,
  asyncHandler(TransactionController.toggleSchedule)
);

export { router as transactionRoutes };
