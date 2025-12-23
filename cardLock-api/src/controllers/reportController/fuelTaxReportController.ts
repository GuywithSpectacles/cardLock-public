// src/controllers/reportController/fuelTaxReportController.ts

import { Response, NextFunction } from 'express';
import { WexTransactionService } from '../../services/soapService/reports/getMCTransExtLocV2/transactionService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateFuelTaxReport,
  FuelTaxFilterOptions,
} from '../../utils/fuelTaxReportMapper.js';
import {
  FuelTaxReportGenerator,
  ViewFormatType,
} from '../../utils/fuelTaxReportGenerator.js';

// Schedule support
import { db } from '../../database/index.js';
import {
  ReportType,
  scheduledReports,
} from '../../database/schemas/scheduledReports.schema.js';
import { and, eq } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';
import { S3Service } from '../../utils/s3Service.js';
import { v4 as uuidv4 } from 'uuid';

export class FuelTaxReportController {
  /**
   * Get fuel tax report
   * NOW WITH 3 MODES:
   * 1. IMMEDIATE (JSON) - Default behavior
   * 2. IMMEDIATE-SAVED (File + DB) - saveReport: true
   * 3. SCHEDULED (Cron) - reportName + frequency
   *
   * @route GET /api/v1/reports/fuel-tax
   */
  static async getFuelTaxReport(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      // Extract all params
      const {
        startDate,
        endDate,
        country,
        currency,
        productType,
        contract,
        state,
        reportType,
        viewFormat,
        // NEW: saveReport flag
        saveReport,
        // Schedule parameters
        scheduleId,
        reportName,
        scheduleEnabled,
        frequency,
        timezone,
        weeklyDays,
        monthlyDay,
        quarterlyStartMonth,
        quarterlyStartDay,
        yearlyMonth,
        yearlyDay,
        emailAddress,
      } = req.validatedQuery;

      // Check if this is a schedule request
      const isScheduleRequest = !!reportName && !!frequency;

      // =====================================================
      // MODE 3: SCHEDULED
      // =====================================================
      if (isScheduleRequest) {
        logger.info(
          'Processing fuel tax schedule request (MODE 3: SCHEDULED)',
          {
            scheduleId,
            reportName,
            frequency,
            userId,
          }
        );

        const filters: FuelTaxFilterOptions = {
          country: country as any,
          currency: currency as any,
          productType: productType as string,
          contract: contract as string,
          state: state as string,
        };

        const parsedWeeklyDays = weeklyDays
          ? (weeklyDays as string).split(',').map((d) => d.trim())
          : undefined;

        const cronExpression = CronHelper.generateCronExpression({
          frequency: frequency as any,
          timezone: (timezone as string) || 'America/Chicago',
          weeklyDays: parsedWeeklyDays,
          monthlyDay: monthlyDay as number,
          quarterlyStartMonth: quarterlyStartMonth as number,
          quarterlyStartDay: quarterlyStartDay as number,
          yearlyMonth: yearlyMonth as number,
          yearlyDay: yearlyDay as number,
        });

        const nextRunAt = CronHelper.calculateNextRunDate(
          cronExpression,
          (timezone as string) || 'America/Chicago'
        );

        // UPDATE existing schedule
        if (scheduleId) {
          const [updatedSchedule] = await db
            .update(scheduledReports)
            .set({
              reportName: reportName as string,
              reportType: (reportType as ReportType) || 'fuel-tax',
              scheduleEnabled: scheduleEnabled !== false,
              frequency: frequency as any,
              cronExpression,
              timezone: (timezone as string) || 'America/Chicago',
              weeklyDays: parsedWeeklyDays as any,
              monthlyDay: monthlyDay as number,
              quarterlyStartMonth: quarterlyStartMonth as number,
              quarterlyStartDay: quarterlyStartDay as number,
              yearlyMonth: yearlyMonth as number,
              yearlyDay: yearlyDay as number,
              emailAddress: emailAddress as string,
              filters: filters as any,
              viewFormat: (viewFormat as ViewFormatType) || 'Excel',
              nextRunAt,
              updatedAt: new Date(),
            })
            .where(eq(scheduledReports.id, scheduleId as string))
            .returning();

          if (!updatedSchedule) {
            throw new AppError('Schedule not found', 404);
          }

          await ReportScheduler.rescheduleReport(updatedSchedule);

          res.status(200).json({
            success: true,
            message: 'Fuel tax schedule updated successfully',
            data: updatedSchedule,
          });
          return;
        }

        // CREATE new schedule
        const [newSchedule] = await db
          .insert(scheduledReports)
          .values({
            userId,
            reportName: reportName as string,
            reportType: (reportType as ReportType) || 'fuel-tax',
            scheduleEnabled: scheduleEnabled !== false,
            frequency: frequency as any,
            cronExpression,
            timezone: (timezone as string) || 'America/Chicago',
            weeklyDays: parsedWeeklyDays as any,
            monthlyDay: monthlyDay as number,
            quarterlyStartMonth: quarterlyStartMonth as number,
            quarterlyStartDay: quarterlyStartDay as number,
            yearlyMonth: yearlyMonth as number,
            yearlyDay: yearlyDay as number,
            emailAddress: emailAddress as string,
            filters: filters as any,
            viewFormat: (viewFormat as ViewFormatType) || 'Excel',
            nextRunAt,
          })
          .returning();

        await ReportScheduler.scheduleReport(newSchedule);

        res.status(201).json({
          success: true,
          message: 'Fuel tax schedule created successfully',
          data: newSchedule,
        });
        return;
      }

      // =====================================================
      // IMMEDIATE MODES (1 & 2) - Require dates
      // =====================================================

      if (!startDate || !endDate) {
        throw new AppError(
          'startDate and endDate are required for immediate report generation. ' +
            'For scheduled reports, provide reportName and frequency instead.',
          400
        );
      }

      logger.info('Fetching fuel tax report', {
        startDate,
        endDate,
        mode: saveReport ? 'IMMEDIATE-SAVED' : 'IMMEDIATE',
        userId,
      });

      // Fetch transactions
      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      const filterOptions: FuelTaxFilterOptions = {
        country: country as any,
        currency: currency as any,
        productType: productType as string,
        contract: contract as string,
        state: state as string,
      };

      // Generate fuel tax report data
      const reportData = generateFuelTaxReport(
        response.transactions,
        filterOptions,
        startDate as string,
        endDate as string
      );

      // =====================================================
      // MODE 2: IMMEDIATE-SAVED (File + DB)
      // =====================================================
      if (saveReport) {
        logger.info('Processing immediate-saved fuel tax report (MODE 2)');

        const format = (viewFormat as ViewFormatType) || 'Excel';

        // Generate report file
        const reportBuffer = await FuelTaxReportGenerator.generateReport({
          reportData,
          viewFormat: format,
        });

        // Generate filename
        const filename = FuelTaxReportGenerator.generateFilename(
          reportName || 'fuel_tax_report',
          startDate as string,
          endDate as string,
          format
        );

        // Upload to S3
        const reportId = uuidv4();
        const s3Key = S3Service.generateReportKey(userId, reportId, filename);
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer)
        );

        logger.info('Fuel tax report uploaded to S3', { s3Key, url });

        // Save to database (frequency = null marks as immediate-saved)
        await db.insert(scheduledReports).values({
          userId,
          reportName:
            reportName || `Fuel Tax Report - ${new Date().toISOString()}`,
          reportType: 'fuel-tax',
          viewFormat: format,
          filters: filterOptions as any,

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

        logger.info(
          'Immediate-saved fuel tax report metadata saved to database'
        );

        // Return file download
        // Return JSON response instead of file download
        res.status(201).json({
          success: true,
          message: 'Fuel tax report generated and saved successfully',
          data: {
            reportName:
              reportName || `Fuel Tax Report - ${new Date().toISOString()}`,
            viewFormat: format,
            s3Key,
            s3Url: url,
            filename,
            filters: filterOptions,
            generatedAt: new Date(),
          },
        });
        return;
      }

      // =====================================================
      // MODE 1: IMMEDIATE (JSON only - existing behavior)
      // =====================================================
      logger.info('Returning immediate JSON fuel tax report (MODE 1)');

      res.status(200).json({
        success: true,
        data: reportData,
        count: reportData.totalRecords,
        filters: filterOptions,
        metadata: {
          carrierName: reportData.carrierName,
          startDate: reportData.startDate,
          endDate: reportData.endDate,
          currency: reportData.currency,
          state: reportData.state,
          fuelType: reportData.fuelType,
        },
        totals: reportData.grandTotals,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all fuel tax scheduled reports for current user
   * @route GET /api/v1/reports/fuel-tax/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching fuel tax scheduled reports', { userId });

      // Fetch only fuel-tax reports
      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      res.status(200).json({
        success: true,
        data: schedules,
        count: schedules.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get single fuel tax scheduled report by ID
   * @route GET /api/v1/reports/fuel-tax/schedules/:scheduleId
   */
  static async getScheduleById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Fetching fuel tax scheduled report', {
        userId,
        scheduleId,
      });

      const [schedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      if (!schedule) {
        throw new AppError('Fuel tax schedule not found', 404);
      }

      res.status(200).json({
        success: true,
        data: schedule,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update fuel tax scheduled report
   * @route PATCH /api/v1/reports/fuel-tax/schedules/:scheduleId
   */
  static async updateSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;
      const updates = req.validatedBody;

      logger.info('Updating fuel tax scheduled report', {
        userId,
        scheduleId,
      });

      // Verify ownership and report type
      const [existingSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Fuel tax schedule not found', 404);
      }

      // If frequency or schedule params changed, regenerate cron
      let cronExpression = existingSchedule.cronExpression;
      let nextRunAt = existingSchedule.nextRunAt;

      if (
        updates.frequency ||
        updates.timezone ||
        updates.weeklyDays ||
        updates.monthlyDay ||
        updates.quarterlyStartMonth ||
        updates.quarterlyStartDay ||
        updates.yearlyMonth ||
        updates.yearlyDay
      ) {
        cronExpression = CronHelper.generateCronExpression({
          frequency: updates.frequency || existingSchedule.frequency,
          timezone: updates.timezone || existingSchedule.timezone,
          weeklyDays: updates.weeklyDays || existingSchedule.weeklyDays,
          monthlyDay: updates.monthlyDay || existingSchedule.monthlyDay,
          quarterlyStartMonth:
            updates.quarterlyStartMonth || existingSchedule.quarterlyStartMonth,
          quarterlyStartDay:
            updates.quarterlyStartDay || existingSchedule.quarterlyStartDay,
          yearlyMonth: updates.yearlyMonth || existingSchedule.yearlyMonth,
          yearlyDay: updates.yearlyDay || existingSchedule.yearlyDay,
        });

        nextRunAt = CronHelper.calculateNextRunDate(
          cronExpression,
          updates.timezone || existingSchedule.timezone
        );
      }

      // Update schedule
      const [updatedSchedule] = await db
        .update(scheduledReports)
        .set({
          ...updates,
          cronExpression,
          nextRunAt,
          updatedAt: new Date(),
        })
        .where(eq(scheduledReports.id, scheduleId as string))
        .returning();

      // Reschedule cron job
      await ReportScheduler.rescheduleReport(updatedSchedule);

      res.status(200).json({
        success: true,
        data: updatedSchedule,
        message: 'Fuel tax schedule updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete fuel tax scheduled report
   * @route DELETE /api/v1/reports/fuel-tax/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting fuel tax scheduled report', {
        userId,
        scheduleId,
      });

      // Verify ownership and report type
      const [existingSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Fuel tax schedule not found', 404);
      }

      // Delete schedule
      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      // Stop cron job
      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Fuel tax schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle fuel tax scheduled report (pause/resume)
   * @route PATCH /api/v1/reports/fuel-tax/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Toggling fuel tax scheduled report', {
        userId,
        scheduleId,
      });

      // Get current schedule
      const [currentSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      if (!currentSchedule) {
        throw new AppError('Fuel tax schedule not found', 404);
      }

      // Toggle enabled status
      const [updatedSchedule] = await db
        .update(scheduledReports)
        .set({
          scheduleEnabled: !currentSchedule.scheduleEnabled,
          updatedAt: new Date(),
        })
        .where(eq(scheduledReports.id, scheduleId as string))
        .returning();

      // Update cron job
      if (updatedSchedule.scheduleEnabled) {
        await ReportScheduler.scheduleReport(updatedSchedule);
      } else {
        ReportScheduler.stopJob(scheduleId as string);
      }

      res.status(200).json({
        success: true,
        data: updatedSchedule,
        message: `Fuel tax schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger fuel tax scheduled report now
   * @route POST /api/v1/reports/fuel-tax/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Manually triggering fuel tax scheduled report', {
        userId,
        scheduleId,
      });

      // Verify ownership and report type
      const [schedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fuel-tax')
          )
        );

      if (!schedule) {
        throw new AppError('Fuel tax schedule not found', 404);
      }

      // Trigger execution
      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Fuel tax report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
