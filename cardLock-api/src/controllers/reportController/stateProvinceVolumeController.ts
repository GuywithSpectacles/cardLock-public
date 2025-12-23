// src/controllers/reportController/stateProvinceVolumeController.ts

import { Response, NextFunction } from 'express';
import { WexTransactionService } from '../../services/soapService/reports/getMCTransExtLocV2/transactionService.js';
import { WexCarrierService } from '../../services/soapService/reports/getCarrierInfo/carrierService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  generateStateProvinceVolumeReport,
  StateProvinceVolumeFilterOptions,
} from '../../utils/stateProvinceVolumeMapper.js';

// Schedule support
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { eq, and } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';

export class StateProvinceVolumeController {
  /**
   * Get State/Province Volume Summary Report
   * 2 MODES:
   * 1. IMMEDIATE (JSON/CSV/Excel/Text/PDF)
   * 2. SCHEDULED (Cron)
   *
   * @route GET /api/v1/reports/volume-by-state-province
   */
  static async getStateProvinceVolumeReport(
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
        currency,
        productType,
        contract,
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
        logger.info('Processing State/Province Volume schedule request (MODE 2: SCHEDULED)', {
          scheduleId,
          reportName,
          frequency,
          userId,
        });

        const filters: StateProvinceVolumeFilterOptions = {
          currency: currency as any,
          productType: productType as string,
          contract: contract as string,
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
              reportType: 'volume-by-state-province',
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
            message: 'State/Province Volume schedule updated successfully',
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
            reportType: 'volume-by-state-province',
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
            viewFormat: (viewFormat as string) || 'Excel',
            nextRunAt,
          })
          .returning();

        await ReportScheduler.scheduleReport(newSchedule);

        res.status(201).json({
          success: true,
          message: 'State/Province Volume schedule created successfully',
          data: newSchedule,
        });
        return;
      }

      // =====================================================
      // MODE 1: IMMEDIATE - Require dates
      // =====================================================

      if (!startDate || !endDate) {
        throw new AppError(
          'startDate and endDate are required for immediate report generation.',
          400
        );
      }

      logger.info('Fetching State/Province Volume report (MODE 1: IMMEDIATE)', {
        startDate,
        endDate,
        userId,
      });

      // Fetch transactions
      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      // Fetch carrier names for enrichment
      logger.info('Fetching carrier information');
      const carrierResponse = await WexCarrierService.getCarriers();
      
      const carrierNameMap = new Map<string, string>();
      carrierResponse.carriers.forEach((carrier) => {
        carrierNameMap.set(carrier.carrierId, carrier.name);
      });

      logger.info(`Loaded ${carrierNameMap.size} carrier names`);

      // Build filter options
      const filterOptions: StateProvinceVolumeFilterOptions = {
        currency: currency as any,
        productType: productType as string,
        contract: contract as string,
      };

      // Generate State/Province Volume report
      const reportData = generateStateProvinceVolumeReport(
        response.transactions,
        filterOptions,
        startDate as string,
        endDate as string,
        carrierNameMap
      );

      logger.info('State/Province Volume report generated', {
        stateProvinceCount: reportData.byStateProvince.length,
        totalRecords: reportData.totalRecords,
      });

      // Return JSON (frontend will handle format conversion or call separate endpoint)
      res.status(200).json({
        success: true,
        data: reportData,
        metadata: {
          startDate,
          endDate,
          viewFormat: viewFormat || 'Excel',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all State/Province Volume scheduled reports for current user
   * @route GET /api/v1/reports/volume-by-state-province/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      logger.info('Fetching State/Province Volume scheduled reports', { userId });

      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(
          and(
            eq(scheduledReports.userId, userId),
            eq(scheduledReports.reportType, 'volume-by-state-province')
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
   * Delete a scheduled State/Province Volume report
   * @route DELETE /api/v1/reports/volume-by-state-province/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      logger.info('Deleting State/Province Volume scheduled report', {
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
            eq(scheduledReports.reportType, 'volume-by-state-province')
          )
        );

      if (!existingSchedule) {
        throw new AppError('State/Province Volume schedule not found', 404);
      }

      await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'State/Province Volume schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Toggle State/Province Volume schedule (pause/resume)
   * @route PATCH /api/v1/reports/volume-by-state-province/schedules/:scheduleId/toggle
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
            eq(scheduledReports.reportType, 'volume-by-state-province')
          )
        );

      if (!currentSchedule) {
        throw new AppError('State/Province Volume schedule not found', 404);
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
        message: `State/Province Volume schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger State/Province Volume schedule now
   * @route POST /api/v1/reports/volume-by-state-province/schedules/:scheduleId/run-now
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
            eq(scheduledReports.reportType, 'volume-by-state-province')
          )
        );

      if (!schedule) {
        throw new AppError('State/Province Volume schedule not found', 404);
      }

      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'State/Province Volume report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}