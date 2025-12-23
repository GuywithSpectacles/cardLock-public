// src/controllers/reportController/externalReportController.ts

import { Response, NextFunction } from 'express';
import { WexTransactionService } from '../../services/soapService/reports/getMCTransExtLocV2/transactionService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateExternalReport,
  getExternalReportColumns,
} from '../../utils/externalReportMapper.js';
import {
  ExternalReportGenerator,
  ExternalReportViewFormat,
} from '../../utils/externalReportGenerator.js';

// Database and S3
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { S3Service } from '../../utils/s3Service.js';
import { v4 as uuidv4 } from 'uuid';

export class ExternalReportController {
  /**
   * Get External Report (Pricing Report)
   * MODE 2: IMMEDIATE-SAVED (File + DB + S3)
   *
   * @route GET /api/v1/reports/external-report
   */
  static async getExternalReport(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      // Extract params
      const { startDate, endDate, viewFormat, reportName } = req.validatedQuery;

      // Validate required params
      if (!startDate || !endDate) {
        throw new AppError('startDate and endDate are required', 400);
      }

      logger.info('Generating External Report (IMMEDIATE-SAVED)', {
        startDate,
        endDate,
        viewFormat,
        userId,
      });

      // Step 1: Fetch transactions
      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      if (response.transactions.length === 0) {
        logger.info('No transactions found for the specified date range');

        res.status(200).json({
          success: true,
          data: [],
          columns: getExternalReportColumns(),
          count: 0,
          message: 'No transactions found for the specified date range',
        });
        return;
      }

      logger.info(`Found ${response.transactions.length} transactions to process`);

      // Step 2: Generate report data
      const reportData = generateExternalReport(
        response.transactions,
        startDate as string,
        endDate as string
      );

      logger.info('External Report data generated', {
        totalRows: reportData.rows.length,
      });

      // Step 3: Generate file in requested format
      const format = (viewFormat as ExternalReportViewFormat) || 'CSV';
      const reportBuffer = await ExternalReportGenerator.generateReport({
        reportData,
        viewFormat: format,
      });

      // Step 4: Generate filename
      const filename = ExternalReportGenerator.generateFilename(
        reportName || 'external_pricing_report',
        startDate as string,
        endDate as string,
        format
      );

      // Step 5: Upload to S3
      const reportId = uuidv4();
      const s3Key = S3Service.generateReportKey(userId, reportId, filename);
      
      const bufferToUpload = typeof reportBuffer === 'string' 
        ? Buffer.from(reportBuffer) 
        : reportBuffer;

      const { url } = await S3Service.uploadFile(
        s3Key,
        bufferToUpload,
        ExternalReportGenerator.getContentType(format)
      );

      logger.info('External Report uploaded to S3', { s3Key, url });

      // Step 6: Save to database
      await db.insert(scheduledReports).values({
        userId,
        reportName:
          reportName || `External Pricing Report - ${new Date().toISOString()}`,
        reportType: 'external-reports',
        viewFormat: format,
        filters: {} as any,
        columns: getExternalReportColumns() as any,

        // NULL frequency = immediate-saved (not scheduled)
        frequency: null as any,
        cronExpression: '',
        scheduleEnabled: false,
        timezone: 'America/Chicago',
        nextRunAt: null,

        // Set generation metadata
        lastRunAt: new Date(),
        lastSuccessAt: new Date(),
        runCount: 1,
        lastReportS3Key: s3Key,
        lastReportS3Url: url,
        status: 'completed',
      });

      logger.info('External Report metadata saved to database');

      // Step 7: Return response
      res.status(201).json({
        success: true,
        message: 'External Pricing Report generated successfully',
        data: {
          reportName:
            reportName || `External Pricing Report - ${new Date().toISOString()}`,
          viewFormat: format,
          s3Key,
          s3Url: url,
          filename,
          totalRecords: reportData.rows.length,
          effectiveDate: reportData.metadata.effectiveDate,
          generatedAt: new Date().toISOString(),
          metadata: reportData.metadata,
        },
      });
    } catch (error) {
      logger.error('Failed to generate External Report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      next(error);
    }
  }

  /**
   * Get all saved External Reports for current user
   * @route GET /api/v1/reports/external-report/history
   */
  static async getReportHistory(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching External Report history', { userId });

      const { eq, and } = await import('drizzle-orm');

      const reports = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'external-reports')
          )
        );

      res.status(200).json({
        success: true,
        data: reports,
        count: reports.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a saved External Report
   * @route DELETE /api/v1/reports/external-report/:reportId
   */
  static async deleteReport(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { reportId } = req.validatedParams;

      logger.info('Deleting External Report', {
        userId,
        reportId,
      });

      const { eq, and } = await import('drizzle-orm');

      const [existingReport] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, reportId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'external-reports')
          )
        );

      if (!existingReport) {
        throw new AppError('External Report not found', 404);
      }

      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, reportId as string));

      res.status(200).json({
        success: true,
        message: 'External Report deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}