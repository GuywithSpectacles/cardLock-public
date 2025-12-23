// src/controllers/reportController/scheduledReportController.ts

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';

import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { ScheduledReportService } from '../../services/soapService/reports/getMCTransExtLocV2/scheduledReportService.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { eq, sql } from 'drizzle-orm';
import { users } from '../../database/schemas/user.schema.js';

export class ScheduledReportController {
  /**
   * Create a new scheduled report
   * @route POST /api/v1/reports/schedules
   */
  static async createSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const scheduleData = req.validatedBody;
      
      logger.info('Creating scheduled report', {
        userId,
        reportName: scheduleData.reportName,
        frequency: scheduleData.frequency,
      });
      
      // Create schedule
      const schedule = await ScheduledReportService.createScheduledReport(
        userId,
        scheduleData
      );
      
      // Schedule the cron job
      await ReportScheduler.scheduleReport(schedule);
      
      res.status(201).json({
        success: true,
        data: schedule,
        message: 'Scheduled report created successfully',
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get all scheduled reports for current user
   * @route GET /api/v1/reports/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      
      logger.info('Fetching scheduled reports', { userId });
      
      const schedules = await ScheduledReportService.getUserScheduledReports(userId);
      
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
   * @route GET /api/v1/reports/schedules/:scheduleId
   */
  static async getScheduleById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;
      
      logger.info('Fetching scheduled report', { userId, scheduleId });
      
      const schedule = await ScheduledReportService.getScheduledReportById(
        userId,
        scheduleId as string
      );
      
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
   * @route PATCH /api/v1/reports/schedules/:scheduleId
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
      
      logger.info('Updating scheduled report', { userId, scheduleId });
      
      // Update schedule
      const updatedSchedule = await ScheduledReportService.updateScheduledReport(
        userId,
        scheduleId as string,
        updates
      );
      
      // Reschedule the cron job
      await ReportScheduler.rescheduleReport(updatedSchedule);
      
      res.status(200).json({
        success: true,
        data: updatedSchedule,
        message: 'Scheduled report updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Delete scheduled report
   * @route DELETE /api/v1/reports/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;
      
      logger.info('Deleting scheduled report', { userId, scheduleId });
      
      // Delete schedule
      await ScheduledReportService.deleteScheduledReport(userId, scheduleId as string);
      
      // Stop the cron job
      ReportScheduler.stopJob(scheduleId as string);
      
      res.status(200).json({
        success: true,
        message: 'Scheduled report deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Manually trigger a scheduled report now
   * @route POST /api/v1/reports/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;
      
      logger.info('Manually triggering scheduled report', { userId, scheduleId });
      
      // Verify ownership
      await ScheduledReportService.getScheduledReportById(userId, scheduleId as string);
      
      // Trigger execution
      await ReportScheduler.triggerReportNow(scheduleId as string);
      
      res.status(200).json({
        success: true,
        message: 'Report execution triggered successfully',
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Pause/Resume scheduled report
   * @route PATCH /api/v1/reports/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;
      
      logger.info('Toggling scheduled report', { userId, scheduleId });
      
      // Get current schedule
      const currentSchedule = await ScheduledReportService.getScheduledReportById(
        userId,
        scheduleId as string
      );
      
      // Toggle enabled status
      const updatedSchedule = await ScheduledReportService.updateScheduledReport(
        userId,
        scheduleId as string,
        {
          scheduleEnabled: !currentSchedule.scheduleEnabled,
        }
      );
      
      // Update cron job
      if (updatedSchedule.scheduleEnabled) {
        await ReportScheduler.scheduleReport(updatedSchedule);
      } else {
        ReportScheduler.stopJob(scheduleId as string);
      }
      
      res.status(200).json({
        success: true,
        data: updatedSchedule,
        message: `Scheduled report ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Get scheduler status (admin only)
   * @route GET /api/v1/reports/schedules/system/status
   */
  static async getSchedulerStatus(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const status = ReportScheduler.getStatus();
      
      res.status(200).json({
        success: true,
        data: status,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get paginated scheduled reports, sorted by createdAt DESC
   * @route GET /api/v1/reports/schedules/paginated
   * @query page, limit
   */
  static async getPaginatedSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      // Fetch total count
      const totalCountResult = await db
        .select({ count: sql`COUNT(*)` })
        .from(scheduledReports)
        .where(eq(scheduledReports.userId, userId));
      const totalCount = Number(totalCountResult[0]?.count || 0);

      // Fetch paginated, sorted reports with user's businessName
      const schedules = await db
        .select({
          id: scheduledReports.id,
          userId: scheduledReports.userId,
          reportName: scheduledReports.reportName,
          scheduleEnabled: scheduledReports.scheduleEnabled,
          frequency: scheduledReports.frequency,
          cronExpression: scheduledReports.cronExpression,
          timezone: scheduledReports.timezone,
          weeklyDays: scheduledReports.weeklyDays,
          monthlyDay: scheduledReports.monthlyDay,
          quarterlyStartMonth: scheduledReports.quarterlyStartMonth,
          quarterlyStartDay: scheduledReports.quarterlyStartDay,
          yearlyMonth: scheduledReports.yearlyMonth,
          yearlyDay: scheduledReports.yearlyDay,
          emailAddress: scheduledReports.emailAddress,
          filters: scheduledReports.filters,
          columns: scheduledReports.columns,
          sortBy: scheduledReports.sortBy,
          reportType: scheduledReports.reportType,
          viewFormat: scheduledReports.viewFormat,
          status: scheduledReports.status,
          lastRunAt: scheduledReports.lastRunAt,
          nextRunAt: scheduledReports.nextRunAt,
          lastSuccessAt: scheduledReports.lastSuccessAt,
          lastErrorMessage: scheduledReports.lastErrorMessage,
          runCount: scheduledReports.runCount,
          lastReportS3Key: scheduledReports.lastReportS3Key,
          lastReportS3Url: scheduledReports.lastReportS3Url,
          createdAt: scheduledReports.createdAt,
          updatedAt: scheduledReports.updatedAt,
          businessName: users.businessName,
        })
        .from(scheduledReports)
        .leftJoin(users, eq(scheduledReports.userId, users.id))
        .where(eq(scheduledReports.userId, userId))
        .orderBy(sql`${scheduledReports.createdAt} DESC`)
        .limit(limit)
        .offset(offset);

      res.status(200).json({
        success: true,
        data: schedules,
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      });
    } catch (error) {
      next(error);
    }
  }
}