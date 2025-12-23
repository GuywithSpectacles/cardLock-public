// src/controllers/reportController/inclusiveCanadianFuelTaxController.ts

import { Response, NextFunction } from 'express';
import { WexTransactionService } from '../../services/soapService/reports/getMCTransExtLocV2/transactionService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateInclusiveCanadianFuelTaxReport,
  InclusiveCanadianFuelTaxFilterOptions,
} from '../../utils/inclusiveCanadianFuelTaxMapper.js';
import {
  InclusiveCanadianFuelTaxGenerator,
  ViewFormatType,
} from '../../utils/inclusiveCanadianFuelTaxGenerator.js';

// Schedule support
import { db } from '../../database/index.js';
import {
  ReportType,
  scheduledReports,
} from '../../database/schemas/scheduledReports.schema.js';
import { and, eq } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';

export class InclusiveCanadianFuelTaxController {
  /**
   * Get Inclusive Canadian Fuel Tax Report
   * NOW WITH 2 MODES:
   * 1. IMMEDIATE (JSON) - Default behavior
   * 2. SCHEDULED (Cron) - reportName + frequency
   *
   * @route GET /api/v1/reports/inclusive-canadian-fuel-tax
   */
  static async getInclusiveCanadianFuelTaxReport(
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
        productType,
        contract,
        state,
        reportType,
        viewFormat,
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
      // MODE 2: SCHEDULED
      // =====================================================
      if (isScheduleRequest) {
        logger.info(
          'Processing Inclusive Canadian Fuel Tax schedule request (MODE 2: SCHEDULED)',
          {
            scheduleId,
            reportName,
            frequency,
            userId,
          }
        );

        const filters: InclusiveCanadianFuelTaxFilterOptions = {
          country: 'Canada', // Always Canada
          currency: 'CAD', // Always CAD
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
              reportType: (reportType as ReportType) || 'inclusive-canadian-fuel-tax',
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
            message: 'Inclusive Canadian Fuel Tax schedule updated successfully',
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
            reportType: (reportType as ReportType) || 'inclusive-canadian-fuel-tax',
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
          message: 'Inclusive Canadian Fuel Tax schedule created successfully',
          data: newSchedule,
        });
        return;
      }

      // =====================================================
      // MODE 1: IMMEDIATE (JSON) - Require dates
      // =====================================================

      if (!startDate || !endDate) {
        throw new AppError(
          'startDate and endDate are required for immediate report generation. ' +
            'For scheduled reports, provide reportName and frequency instead.',
          400
        );
      }

      logger.info('Fetching Inclusive Canadian Fuel Tax report', {
        startDate,
        endDate,
        mode: 'IMMEDIATE',
        userId,
      });

      // Fetch transactions
      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      const filterOptions: InclusiveCanadianFuelTaxFilterOptions = {
        country: 'Canada', // Always Canada
        currency: 'CAD', // Always CAD
        productType: productType as string,
        contract: contract as string,
        state: state as string,
      };

      // Generate report data
      const reportData = generateInclusiveCanadianFuelTaxReport(
        response.transactions,
        filterOptions,
        startDate as string,
        endDate as string
      );

      logger.info('Returning immediate JSON Inclusive Canadian Fuel Tax report');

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
   * Get all Inclusive Canadian Fuel Tax scheduled reports for current user
   * @route GET /api/v1/reports/inclusive-canadian-fuel-tax/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching Inclusive Canadian Fuel Tax scheduled reports', { userId });

      // Fetch only inclusive-canadian-fuel-tax reports
      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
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
   * Get single scheduled report by ID
   * @route GET /api/v1/reports/inclusive-canadian-fuel-tax/schedules/:scheduleId
   */
  static async getScheduleById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Fetching Inclusive Canadian Fuel Tax scheduled report', {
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
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
          )
        );

      if (!schedule) {
        throw new AppError('Inclusive Canadian Fuel Tax schedule not found', 404);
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
   * Update scheduled report
   * @route PATCH /api/v1/reports/inclusive-canadian-fuel-tax/schedules/:scheduleId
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

      logger.info('Updating Inclusive Canadian Fuel Tax scheduled report', {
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
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Inclusive Canadian Fuel Tax schedule not found', 404);
      }

      // Regenerate cron if needed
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
        message: 'Inclusive Canadian Fuel Tax schedule updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete scheduled report
   * @route DELETE /api/v1/reports/inclusive-canadian-fuel-tax/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting Inclusive Canadian Fuel Tax scheduled report', {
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
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Inclusive Canadian Fuel Tax schedule not found', 404);
      }

      // Delete schedule
      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      // Stop cron job
      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Inclusive Canadian Fuel Tax schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle scheduled report (pause/resume)
   * @route PATCH /api/v1/reports/inclusive-canadian-fuel-tax/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Toggling Inclusive Canadian Fuel Tax scheduled report', {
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
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
          )
        );

      if (!currentSchedule) {
        throw new AppError('Inclusive Canadian Fuel Tax schedule not found', 404);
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
        message: `Inclusive Canadian Fuel Tax schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger scheduled report now
   * @route POST /api/v1/reports/inclusive-canadian-fuel-tax/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Manually triggering Inclusive Canadian Fuel Tax scheduled report', {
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
            eq(scheduledReports.reportType, 'inclusive-canadian-fuel-tax')
          )
        );

      if (!schedule) {
        throw new AppError('Inclusive Canadian Fuel Tax schedule not found', 404);
      }

      // Trigger execution
      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Inclusive Canadian Fuel Tax report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}