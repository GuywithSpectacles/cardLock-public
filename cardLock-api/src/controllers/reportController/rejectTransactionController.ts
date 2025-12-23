// src/controllers/reportController/rejectTransactionController.ts

import { Response, NextFunction } from 'express';
import { WexRejectTransactionService } from '../../services/soapService/reports/getTranRejects/rejectTransactionService.js';
import { WexCardSummaryService } from '../../services/soapService/reports/getCardSummaries/cardSummaryService.js';
import { WexCarrierService } from '../../services/soapService/reports/getCarrierInfo/carrierService.js';
import { WexPolicyService } from '../../services/soapService/reports/getPolicyDescriptions/policyService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateRejectTransactionReport,
  RejectTransactionFilterOptions,
} from '../../utils/rejectTransactionMapper.js';
import {
  RejectTransactionGenerator,
  ViewFormatType,
} from '../../utils/rejectTransactionGenerator.js';

// Schedule support
import { db } from '../../database/index.js';
import {
  ReportType,
  scheduledReports,
} from '../../database/schemas/scheduledReports.schema.js';
import { and, eq } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';

export class RejectTransactionController {
  /**
   * Get Reject Transaction Report
   * 2 MODES:
   * 1. IMMEDIATE (JSON) - Default behavior
   * 2. SCHEDULED (Cron) - reportName + frequency
   *
   * @route GET /api/v1/reports/reject-transaction
   */
  static async getRejectTransactionReport(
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
        cardNumber,
        locationId,
        invoice,
        policyNumber,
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
          'Processing Reject Transaction schedule request (MODE 2: SCHEDULED)',
          {
            scheduleId,
            reportName,
            frequency,
            userId,
          }
        );

        const filters: RejectTransactionFilterOptions = {
          cardNumber: cardNumber as string,
          locationId: locationId as string,
          invoice: invoice as string,
          policyNumber: policyNumber as number,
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
              reportType: (reportType as ReportType) || 'reject-transaction',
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
            message: 'Reject Transaction schedule updated successfully',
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
            reportType: (reportType as ReportType) || 'reject-transaction',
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
          message: 'Reject Transaction schedule created successfully',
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

      logger.info('Fetching Reject Transaction report', {
        startDate,
        endDate,
        mode: 'IMMEDIATE',
        userId,
      });

      // Fetch reject transactions (with optional filters passed to API)
      const rejectResponse = await WexRejectTransactionService.getRejectTransactionsByDateRange(
        startDate as string,
        endDate as string,
        cardNumber as string | undefined,
        invoice as string | undefined,
        locationId as string | undefined
      );

      // Fetch enrichment data (card summaries, carrier info, policies)
      logger.info('Fetching enrichment data (cards, carrier info, policies)');
      const [cardMap, carrierResponse, policyResponse] = await Promise.all([
        WexCardSummaryService.getCardSummariesMap(),
        WexCarrierService.getCarriers(),
        WexPolicyService.getPolicies(),
      ]);

      // Get the first carrier (or primary carrier)
      // Note: Since getTranRejects doesn't return carrierId, we use the first carrier from the list
      const carrierInfo = carrierResponse.carriers.length > 0 
        ? carrierResponse.carriers[0] 
        : null;

      if (!carrierInfo) {
        logger.warn('No carrier information found');
      }

      // Build policy map
      const policyMap = new Map();
      policyResponse.policies.forEach((policy) => {
        policyMap.set(policy.policyNumber, policy);
      });

      const filterOptions: RejectTransactionFilterOptions = {
        cardNumber: cardNumber as string,
        locationId: locationId as string,
        invoice: invoice as string,
        policyNumber: policyNumber as number,
      };

      // Generate enriched report data
      const reportData = await generateRejectTransactionReport(
        rejectResponse.rejects,
        cardMap,
        carrierInfo,
        policyMap,
        filterOptions,
        startDate as string,
        endDate as string
      );

      logger.info('Returning immediate JSON Reject Transaction report');

      res.status(200).json({
        success: true,
        data: reportData,
        count: reportData.totalRecords,
        filters: filterOptions,
        metadata: {
          carrierName: reportData.carrierName,
          carrierId: reportData.carrierId,
          startDate: reportData.startDate,
          endDate: reportData.endDate,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all Reject Transaction scheduled reports for current user
   * @route GET /api/v1/reports/reject-transaction/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching Reject Transaction scheduled reports', { userId });

      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'reject-transaction')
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
   * @route GET /api/v1/reports/reject-transaction/schedules/:scheduleId
   */
  static async getScheduleById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Fetching Reject Transaction scheduled report', {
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
            eq(scheduledReports.reportType, 'reject-transaction')
          )
        );

      if (!schedule) {
        throw new AppError('Reject Transaction schedule not found', 404);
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
   * @route PATCH /api/v1/reports/reject-transaction/schedules/:scheduleId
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

      logger.info('Updating Reject Transaction scheduled report', {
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
            eq(scheduledReports.reportType, 'reject-transaction')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Reject Transaction schedule not found', 404);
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
        message: 'Reject Transaction schedule updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete scheduled report
   * @route DELETE /api/v1/reports/reject-transaction/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting Reject Transaction scheduled report', {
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
            eq(scheduledReports.reportType, 'reject-transaction')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Reject Transaction schedule not found', 404);
      }

      // Delete schedule
      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      // Stop cron job
      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Reject Transaction schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle scheduled report (pause/resume)
   * @route PATCH /api/v1/reports/reject-transaction/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Toggling Reject Transaction scheduled report', {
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
            eq(scheduledReports.reportType, 'reject-transaction')
          )
        );

      if (!currentSchedule) {
        throw new AppError('Reject Transaction schedule not found', 404);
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
        message: `Reject Transaction schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger scheduled report now
   * @route POST /api/v1/reports/reject-transaction/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Manually triggering Reject Transaction scheduled report', {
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
            eq(scheduledReports.reportType, 'reject-transaction')
          )
        );

      if (!schedule) {
        throw new AppError('Reject Transaction schedule not found', 404);
      }

      // Trigger execution
      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Reject Transaction report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}