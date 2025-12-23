// src/controllers/reportController/cardStatusController.ts
// UPDATED: JSON response support + correct API usage

import { Response, NextFunction } from 'express';
import { WexCardStatusService } from '../../services/soapService/reports/cardStatus/cardStatusService.js';
import { WexCarrierService } from '../../services/soapService/reports/getCarrierInfo/carrierService.js';
import { WexPolicyService } from '../../services/soapService/reports/getPolicyDescriptions/policyService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateCardStatusReport,
  getCardStatusColumns,
  CardStatusFilterOptions,
} from '../../utils/cardStatusMapper.js';
import { CardStatusReportGenerator } from '../../utils/cardStatusReportGenerator.js';

// Schedule support
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { eq, and } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';

export class CardStatusReportController {
  /**
   * Get Card Status Report
   * 2 MODES:
   * 1. IMMEDIATE (JSON, PDF, or Excel)
   * 2. SCHEDULED (Cron)
   *
   * @route GET /api/v1/reports/card-status
   */
  static async getCardStatusReport(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      // Extract all params
      const {
        status,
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
          'Processing Card Status Report schedule request (MODE 2: SCHEDULED)',
          {
            scheduleId,
            reportName,
            frequency,
            userId,
          }
        );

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
              reportType: 'card-status',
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
              filters: { status } as any,
              viewFormat: (viewFormat as string) || 'Excel',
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
            message: 'Card Status Report schedule updated successfully',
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
            reportType: 'card-status',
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
            filters: { status } as any,
            viewFormat: (viewFormat as string) || 'Excel',
            nextRunAt,
          })
          .returning();

        await ReportScheduler.scheduleReport(newSchedule);

        res.status(201).json({
          success: true,
          message: 'Card Status Report schedule created successfully',
          data: newSchedule,
        });
        return;
      }

      // =====================================================
      // MODE 1: IMMEDIATE
      // =====================================================
      logger.info('Fetching Card Status Report (MODE 1: IMMEDIATE)', {
        status,
        viewFormat,
        userId,
      });

      // Step 1: Fetch card summaries
      const cardSummariesResponse = await WexCardStatusService.getCardSummaries(
        status as string | undefined
      );

      if (cardSummariesResponse.cards.length === 0) {
        logger.info('No cards found for the specified status');

        // Return empty response based on format
        if (viewFormat === 'JSON') {
          res.status(200).json({
            success: true,
            data: {
              carrierName: '',
              carrierId: '',
              status: status || 'All',
              totalRecords: 0,
              cards: [],
            },
            count: 0,
            columns: getCardStatusColumns(),
            message: 'No cards found for the specified status',
          });
          return;
        }

        // For PDF/Excel, generate empty report
        const emptyReportData = {
          carrierName: '',
          carrierId: '',
          status: status as string || 'All',
          totalRecords: 0,
          cards: [],
        };

        const reportBuffer = await CardStatusReportGenerator.generateReport({
          reportData: emptyReportData,
          viewFormat: viewFormat as 'PDF' | 'Excel',
        });

        const filename = CardStatusReportGenerator.generateFilename(
          'card_status_report',
          viewFormat as 'PDF' | 'Excel'
        );

        res.setHeader(
          'Content-Type',
          CardStatusReportGenerator.getContentType(viewFormat as 'PDF' | 'Excel')
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${filename}"`
        );
        res.send(reportBuffer);
        return;
      }

      logger.info(`Found ${cardSummariesResponse.cards.length} cards to process`);

      // Step 2: Fetch detailed data for all cards (in batches)
      const cardDataMap = await WexCardStatusService.getCardStatusDataBatch(
        cardSummariesResponse.cards,
        10
      );

      // Step 3: Fetch carrier info and policies
      logger.info('Fetching carrier info and policies');
      const [carrierResponse, policyResponse] = await Promise.all([
        WexCarrierService.getCarriers(),
        WexPolicyService.getPolicies(),
      ]);

      // Get first carrier (or primary carrier)
      const carrierInfo = carrierResponse.carriers.length > 0
        ? carrierResponse.carriers[0]
        : null;

      // Build policy map
      const policyMap = new Map();
      policyResponse.policies.forEach((policy) => {
        policyMap.set(policy.policyNumber, policy);
      });

      // Step 4: Generate report
      const reportData = await generateCardStatusReport(
        cardDataMap,
        carrierInfo,
        policyMap,
        status as string | undefined
      );

      logger.info('Card Status Report generated', {
        totalRows: reportData.cards.length,
      });

      // If JSON format (default), return JSON
      if (!viewFormat || viewFormat === 'JSON') {
        res.status(200).json({
          success: true,
          data: reportData,
          count: reportData.totalRecords,
          columns: getCardStatusColumns(),
          metadata: {
            carrierName: reportData.carrierName,
            carrierId: reportData.carrierId,
            status: reportData.status,
          },
        });
        return;
      }

      // If PDF/Excel format, generate file
      if (viewFormat === 'PDF' || viewFormat === 'Excel') {
        const reportBuffer = await CardStatusReportGenerator.generateReport({
          reportData,
          viewFormat: viewFormat as 'PDF' | 'Excel',
        });

        const filename = CardStatusReportGenerator.generateFilename(
          'card_status_report',
          viewFormat as 'PDF' | 'Excel'
        );

        res.setHeader(
          'Content-Type',
          CardStatusReportGenerator.getContentType(viewFormat as 'PDF' | 'Excel')
        );
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${filename}"`
        );
        res.send(reportBuffer);
        return;
      }

      // Fallback to JSON
      res.status(200).json({
        success: true,
        data: reportData,
        count: reportData.totalRecords,
        columns: getCardStatusColumns(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all Card Status Report scheduled reports for current user
   * @route GET /api/v1/reports/card-status/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching Card Status Report scheduled reports', { userId });

      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'card-status')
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
   * Delete a scheduled Card Status Report
   * @route DELETE /api/v1/reports/card-status/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting Card Status Report scheduled report', {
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
            eq(scheduledReports.reportType, 'card-status')
          )
        );

      if (!existingSchedule) {
        throw new AppError('Card Status Report schedule not found', 404);
      }

      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Card Status Report schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle Card Status Report schedule (pause/resume)
   * @route PATCH /api/v1/reports/card-status/schedules/:scheduleId/toggle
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
            eq(scheduledReports.reportType, 'card-status')
          )
        );

      if (!currentSchedule) {
        throw new AppError('Card Status Report schedule not found', 404);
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
        message: `Card Status Report schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger Card Status Report schedule now
   * @route POST /api/v1/reports/card-status/schedules/:scheduleId/run-now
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
            eq(scheduledReports.reportType, 'card-status')
          )
        );

      if (!schedule) {
        throw new AppError('Card Status Report schedule not found', 404);
      }

      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Card Status Report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}