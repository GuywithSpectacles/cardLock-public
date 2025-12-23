// src/controllers/reportController/fixedCardController.ts

import { Response, NextFunction } from 'express';
import { WexFixedCardService } from '../../services/soapService/reports/fixedCard/fixedCardService.js';
import { WexPolicyService } from '../../services/soapService/reports/getPolicyDescriptions/policyService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateFixedCardReport,
  getFixedCardColumns,
} from '../../utils/fixedCardMapper.js';

// Schedule support
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { eq, and } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';

export class FixedCardReportController {
  /**
   * Get Fixed Card Export Report
   * 2 MODES:
   * 1. IMMEDIATE (CSV)
   * 2. SCHEDULED (Cron)
   *
   * @route GET /api/v1/reports/fixed-card-export
   */
  static async getFixedCardReport(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      // Extract all params
      const {
        createdSince,
        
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
        logger.info('Processing Fixed Card Export schedule request (MODE 2: SCHEDULED)', {
          scheduleId,
          reportName,
          frequency,
          userId,
        });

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
              reportType: 'fixed-card-export',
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
              filters: { createdSince } as any,
              viewFormat: 'CSV',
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
            message: 'Fixed Card Export schedule updated successfully',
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
            reportType: 'fixed-card-export',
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
            filters: { createdSince } as any,
            viewFormat: 'CSV',
            nextRunAt,
          })
          .returning();

        await ReportScheduler.scheduleReport(newSchedule);

        res.status(201).json({
          success: true,
          message: 'Fixed Card Export schedule created successfully',
          data: newSchedule,
        });
        return;
      }

      // =====================================================
      // MODE 1: IMMEDIATE - Require createdSince
      // =====================================================

      if (!createdSince) {
        throw new AppError(
          'createdSince is required for immediate report generation.',
          400
        );
      }

      logger.info('Fetching Fixed Card Export report (MODE 1: IMMEDIATE)', {
        createdSince,
        userId,
      });

      // Step 1: Fetch card descriptions
      const cardDescriptionsResponse = await WexFixedCardService.getCardDescriptions(
        createdSince as string
      );

      // Get column structure (always return this)
      const columns = getFixedCardColumns();

      if (cardDescriptionsResponse.cards.length === 0) {
        logger.info('No cards found for the specified date');
        
        res.status(200).json({
          success: true,
          data: [],
          count: 0,
          columns, // ✅ Include columns even when empty
          message: 'No cards found for the specified date',
        });
        return;
      }

      logger.info(`Found ${cardDescriptionsResponse.cards.length} cards to process`);

      // Step 2: Fetch detailed data for all cards (in batches)
      const cardNumbers = cardDescriptionsResponse.cards.map((c) => c.cardNumber);
      const cardDataMap = await WexFixedCardService.getFixedCardDataBatch(cardNumbers, 10);

      // Step 3: Fetch policies
      logger.info('Fetching policy descriptions');
      const policyResponse = await WexPolicyService.getPolicies();
      const policyMap = new Map();
      policyResponse.policies.forEach((policy) => {
        policyMap.set(policy.policyNumber, policy);
      });

      // Step 4: Generate report
      const reportData = await generateFixedCardReport(cardDataMap, policyMap);

      logger.info('Fixed Card Export report generated', {
        totalRows: reportData.length,
      });

      // Return JSON (frontend can convert to CSV if needed)
      res.status(200).json({
        success: true,
        data: reportData,
        count: reportData.length,
        columns, // ✅ Include columns with data
        metadata: {
          createdSince,
          viewFormat: 'CSV',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all Fixed Card Export scheduled reports for current user
   * @route GET /api/v1/reports/fixed-card-export/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching Fixed Card Export scheduled reports', { userId });

      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fixed-card-export')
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
   * Delete a scheduled Fixed Card Export report
   * @route DELETE /api/v1/reports/fixed-card-export/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting Fixed Card Export scheduled report', {
        userId,
        scheduleId,
      });

      const [existingSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fixed-card-export')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Fixed Card Export schedule not found', 404);
      }

      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Fixed Card Export schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle Fixed Card Export schedule (pause/resume)
   * @route PATCH /api/v1/reports/fixed-card-export/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      const [currentSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fixed-card-export')
          )
        );

      if (!currentSchedule) {
        throw new AppError('Fixed Card Export schedule not found', 404);
      }

      const [updatedSchedule] = await db
        .update(scheduledReports)
        .set({
          scheduleEnabled: !currentSchedule.scheduleEnabled,
          updatedAt: new Date(),
        })
        .where(eq(scheduledReports.id, scheduleId as string))
        .returning();

      if (updatedSchedule.scheduleEnabled) {
        await ReportScheduler.scheduleReport(updatedSchedule);
      } else {
        ReportScheduler.stopJob(scheduleId as string);
      }

      res.status(200).json({
        success: true,
        data: updatedSchedule,
        message: `Fixed Card Export schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger Fixed Card Export schedule now
   * @route POST /api/v1/reports/fixed-card-export/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      const [schedule] = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.id, scheduleId as string),
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'fixed-card-export')
          )
        );

      if (!schedule) {
        throw new AppError('Fixed Card Export schedule not found', 404);
      }

      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Fixed Card Export report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}