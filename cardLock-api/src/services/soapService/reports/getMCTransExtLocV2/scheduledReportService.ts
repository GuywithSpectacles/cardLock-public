// src/services/reportService/scheduledReportService.ts

import { db } from '../../../../database/index.js';
import {
  scheduledReports,
  ScheduledReport,
  InsertScheduledReport,
} from '../../../../database/schemas/scheduledReports.schema.js';
import { eq, and, sql } from 'drizzle-orm';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { CronHelper } from '../../../../utils/cronHelper.js';
import { WexTransactionService } from '../../../soapService/reports/getMCTransExtLocV2/transactionService.js';
import { applyFilters } from '../../../../utils/transactionUtils.js';
import { ExcelGenerator } from '../../../../utils/excelGenerator.js';
import { S3Service } from '../../../../utils/s3Service.js';
import { EmailService, emailService } from '../../../../utils/emailService.js';
import {
  parseSortRules,
  sortTransformedData,
  validateSortColumns,
} from '../../../../utils/transactionSortUtils.js';
import { transformWithSelectedColumns } from '../../../../utils/columnMapper.js';
import { maskCardNumber } from '../../../../utils/transactionUtils.js';

export class ScheduledReportService {
  /**
   * Create a new scheduled report
   */
  static async createScheduledReport(
    userId: string,
    data: InsertScheduledReport
  ): Promise<ScheduledReport> {
    try {
      // Generate cron expression
      const cronExpression = CronHelper.generateCronExpression({
        frequency: data.frequency,
        timezone: data.timezone,
        weeklyDays: data.weeklyDays,
        monthlyDay: data.monthlyDay,
        quarterlyStartMonth: data.quarterlyStartMonth,
        quarterlyStartDay: data.quarterlyStartDay,
        yearlyMonth: data.yearlyMonth,
        yearlyDay: data.yearlyDay,
      });

      // Calculate next run date
      const nextRunAt = CronHelper.calculateNextRunDate(
        cronExpression,
        data.timezone
      );

      logger.info('Creating scheduled report', {
        userId,
        reportName: data.reportName,
        frequency: data.frequency,
        cronExpression,
        nextRunAt,
      });

      // Prepare DB insert object (only schema fields)
      const dbInsert: any = {
        ...data,
        // Only include cronExpression and nextRunAt if they exist in the schema
        ...(scheduledReports.cronExpression ? { cronExpression } : {}),
        ...(scheduledReports.nextRunAt ? { nextRunAt } : {}),
      };
      // Sanitize filters.currency to CurrencyType if present
      if (dbInsert.filters && typeof dbInsert.filters.currency === 'string') {
        const allowed: string[] = ['USD', 'CAD', 'MXN', 'MULTI'];
        dbInsert.filters.currency = allowed.includes(dbInsert.filters.currency)
          ? dbInsert.filters.currency
          : undefined;
      }
      // Remove any properties not in the schema
      const allowedFields = [
        'userId',
        'reportName',
        'scheduleEnabled',
        'frequency',
        'timezone',
        'weeklyDays',
        'monthlyDay',
        'quarterlyStartMonth',
        'quarterlyStartDay',
        'yearlyMonth',
        'yearlyDay',
        'emailAddress',
        'filters',
        'columns',
        'cronExpression',
        'nextRunAt',
        'createdAt',
        'updatedAt',
        'status',
        'lastRunAt',
        'lastSuccessAt',
        'runCount',
        'lastReportS3Key',
        'lastReportS3Url',
        'lastErrorMessage',
      ];
      Object.keys(dbInsert).forEach((key) => {
        if (!allowedFields.includes(key)) {
          delete dbInsert[key];
        }
      });
      // Insert into database
      const [report] = await db
        .insert(scheduledReports)
        .values(dbInsert)
        .returning();

      logger.info('Scheduled report created', {
        id: report.id,
        reportName: report.reportName,
      });

      return report;
    } catch (error) {
      logger.error('Failed to create scheduled report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to create scheduled report', 500);
    }
  }

  /**
   * Get all scheduled reports for a user
   */
  static async getUserScheduledReports(
    userId: string
  ): Promise<ScheduledReport[]> {
    try {
      const reports = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            sql`${scheduledReports.reportType} IN ('build-custom-transaction')`
          )
        );

      return reports;
    } catch (error) {
      logger.error('Failed to fetch user scheduled reports', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to fetch scheduled reports', 500);
    }
  }

  /**
   * Get scheduled report by ID
   */
  static async getScheduledReportById(
    userId: string,
    reportId: string
  ): Promise<ScheduledReport> {
    try {
      const [report] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, reportId),
            eq(scheduledReports.userId, userId)
          )
        );

      if (!report) {
        throw new AppError('Scheduled report not found', 404);
      }

      return report;
    } catch (error) {
      if (error instanceof AppError) throw error;

      logger.error('Failed to fetch scheduled report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to fetch scheduled report', 500);
    }
  }

  /**
   * Update scheduled report
   */
  static async updateScheduledReport(
    userId: string,
    reportId: string,
    updates: Partial<InsertScheduledReport>
  ): Promise<ScheduledReport> {
    try {
      // If frequency or schedule params changed, regenerate cron expression
      let cronExpression: string | undefined;
      let nextRunAt: Date | undefined;

      if (
        updates.frequency ||
        updates.weeklyDays ||
        updates.monthlyDay ||
        updates.quarterlyStartMonth ||
        updates.quarterlyStartDay ||
        updates.yearlyMonth ||
        updates.yearlyDay
      ) {
        // Get current report to merge with updates
        const currentReport = await this.getScheduledReportById(
          userId,
          reportId
        );

        cronExpression = CronHelper.generateCronExpression({
          frequency: updates.frequency || currentReport.frequency,
          timezone: updates.timezone || currentReport.timezone,
          weeklyDays:
            updates.weeklyDays || currentReport.weeklyDays || undefined,
          monthlyDay:
            updates.monthlyDay || currentReport.monthlyDay || undefined,
          quarterlyStartMonth:
            updates.quarterlyStartMonth ||
            currentReport.quarterlyStartMonth ||
            undefined,
          quarterlyStartDay:
            updates.quarterlyStartDay ||
            currentReport.quarterlyStartDay ||
            undefined,
          yearlyMonth:
            updates.yearlyMonth || currentReport.yearlyMonth || undefined,
          yearlyDay: updates.yearlyDay || currentReport.yearlyDay || undefined,
        }) as string | undefined;

        if (nextRunAt !== null) {
          nextRunAt = CronHelper.calculateNextRunDate(
            cronExpression ?? null,
            updates.timezone || currentReport.timezone
          ) as Date | undefined;
        }
      }

      const updateData: any = {
        ...updates,
        updatedAt: new Date(),
      };

      if (cronExpression) updateData.cronExpression = cronExpression;
      if (nextRunAt) updateData.nextRunAt = nextRunAt;

      const [updatedReport] = await db
        .update(scheduledReports)
        .set(updateData)
        .where(
          and(
            eq(scheduledReports.id, reportId),
            eq(scheduledReports.userId, userId)
          )
        )
        .returning();

      if (!updatedReport) {
        throw new AppError('Scheduled report not found', 404);
      }

      logger.info('Scheduled report updated', {
        id: reportId,
        reportName: updatedReport.reportName,
      });

      return updatedReport;
    } catch (error) {
      if (error instanceof AppError) throw error;

      logger.error('Failed to update scheduled report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to update scheduled report', 500);
    }
  }

  /**
   * Delete scheduled report
   */
  static async deleteScheduledReport(
    userId: string,
    reportId: string
  ): Promise<void> {
    try {
      const result = await db
        .delete(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, reportId),
            eq(scheduledReports.userId, userId)
          )
        )
        .returning();

      if (result.length === 0) {
        throw new AppError('Scheduled report not found', 404);
      }

      logger.info('Scheduled report deleted', { id: reportId });
    } catch (error) {
      if (error instanceof AppError) throw error;

      logger.error('Failed to delete scheduled report', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to delete scheduled report', 500);
    }
  }

  /**
   * Execute scheduled report (generate and send)
   */
  static async executeScheduledReport(reportId: string): Promise<void> {
    try {
      // Get report
      const [report] = await db
        .select()
        .from(scheduledReports)
        .where(eq(scheduledReports.id, reportId));

      if (!report) {
        throw new AppError('Scheduled report not found', 404);
      }

      if (!report.scheduleEnabled) {
        logger.info('Scheduled report is disabled, skipping execution', {
          reportId,
        });
        return;
      }

      // Check biweekly logic
      if (report.frequency === 'biweekly') {
        if (!CronHelper.shouldRunBiweekly(report.lastRunAt)) {
          logger.info('Skipping biweekly run (not yet 2 weeks)', { reportId });
          return;
        }
      }

      logger.info('Executing scheduled report', {
        reportId,
        reportName: report.reportName,
      });

      // Calculate date range (last period based on frequency)
      const { startDate, endDate } = this.calculateDateRange(report.frequency ?? '');

      // Fetch transactions
      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate.toISOString(),
        endDate.toISOString()
      );

      // Apply filters
      const filteredTransactions = applyFilters(
        response.transactions,
        report.filters || {}
      );

      logger.info('Transactions fetched and filtered', {
        reportId,
        totalCount: response.transactions.length,
        filteredCount: filteredTransactions.length,
      });

      // Mask card numbers if needed
      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: report.filters?.showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      logger.info('Transactions fetched and filtered', {
        reportId,
        totalCount: response.transactions.length,
        filteredCount: processedTransactions.length,
      });

      // NEW: Transform and sort data
      const columnsToUse = report.columns || [];
      let transformedData = transformWithSelectedColumns(
        processedTransactions,
        columnsToUse
      );

      // Apply sorting if configured
      if (report && report.sortBy) {
        try {
          const sortRules = parseSortRules(report.sortBy);

          // Validate sort columns exist
          if (columnsToUse.length > 0) {
            validateSortColumns(sortRules, columnsToUse);
          }

          transformedData = sortTransformedData(transformedData, sortRules);

          logger.info('Applied sorting to scheduled report', {
            reportId,
            sortRules: sortRules
              .map((r) => `${r.column}:${r.order}`)
              .join(', '),
          });
        } catch (sortError) {
          logger.warn('Failed to apply sorting, continuing without sort', {
            reportId,
            error:
              sortError instanceof Error ? sortError.message : 'Unknown error',
          });
        }
      }

      // Generate Excel with sorted data
      const excelBuffer = await ExcelGenerator.generateExcelBuffer({
        reportName: report.reportName,
        transactions: processedTransactions, // Still need original for summary
        columns: columnsToUse,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        sortedData: transformedData, // Pass pre-sorted data
      });

      // Generate filename
      const filename = ExcelGenerator.generateFilename(
        report.reportName,
        startDate.toISOString().split('T')[0],
        endDate.toISOString().split('T')[0]
      );

      // Upload to S3
      const s3Key = S3Service.generateReportKey(
        report.userId,
        report.id,
        filename
      );
      const { url } = await S3Service.uploadFile(s3Key, excelBuffer);

      logger.info('Report uploaded to S3', {
        reportId,
        s3Key,
      });

      // Send email if configured
      if (report.emailAddress && EmailService.isConfigured()) {
        await emailService.sendScheduledReport({
          to: report.emailAddress,
          reportName: report.reportName,
          downloadUrl: url,
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0],
          transactionCount: filteredTransactions.length,
          expiresIn: '7 days',
        });
      }

      // Update report status
      const nextRunAt = CronHelper.calculateNextRunDate(
        report.cronExpression,
        report.timezone
      );

      await db
        .update(scheduledReports)
        .set({
          lastRunAt: new Date(),
          lastSuccessAt: new Date(),
          nextRunAt,
          runCount: report.runCount + 1,
          lastReportS3Key: s3Key,
          lastReportS3Url: url,
          lastErrorMessage: null,
          status: 'active',
        })
        .where(eq(scheduledReports.id, reportId));

      logger.info('Scheduled report executed successfully', {
        reportId,
        reportName: report.reportName,
        nextRunAt,
      });
    } catch (error) {
      logger.error('Failed to execute scheduled report', {
        reportId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      // Update error status
      await db
        .update(scheduledReports)
        .set({
          lastRunAt: new Date(),
          lastErrorMessage:
            error instanceof Error ? error.message : 'Unknown error',
          status: 'failed',
        })
        .where(eq(scheduledReports.id, reportId));

      throw error;
    }
  }

  /**
   * Get all active scheduled reports (for cron scheduler)
   */
  static async getActiveScheduledReports(): Promise<ScheduledReport[]> {
    try {
      const reports = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.scheduleEnabled, true),
            eq(scheduledReports.status, 'active')
          )
        );

      return reports;
    } catch (error) {
      logger.error('Failed to fetch active scheduled reports', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return [];
    }
  }

  /**
   * Calculate date range based on frequency
   */
  private static calculateDateRange(frequency: string): {
    startDate: Date;
    endDate: Date;
  } {
    const now = new Date();
    const endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);

    let startDate = new Date(now);

    switch (frequency) {
      case 'daily':
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        break;

      case 'weekly':
      case 'biweekly':
        startDate.setDate(startDate.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        break;

      case 'monthly':
        startDate.setMonth(startDate.getMonth() - 1);
        startDate.setHours(0, 0, 0, 0);
        break;

      case 'quarterly':
        startDate.setMonth(startDate.getMonth() - 3);
        startDate.setHours(0, 0, 0, 0);
        break;

      case 'yearly':
        startDate.setFullYear(startDate.getFullYear() - 1);
        startDate.setHours(0, 0, 0, 0);
        break;

      default:
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
    }

    return { startDate, endDate };
  }
}
