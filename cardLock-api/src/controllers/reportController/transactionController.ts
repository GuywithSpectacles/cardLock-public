// src/controllers/reportController/transactionController.ts

import { Response, NextFunction } from 'express';
import { WexTransactionService } from '../../services/soapService/reports/getMCTransExtLocV2/transactionService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import {
  applyFilters,
  transformTransactionsToExcel,
  TransactionFilterOptions,
  maskCardNumber,
} from '../../utils/transactionUtils.js';
import {
  transformWithSelectedColumns,
  parseColumnNames,
} from '../../utils/columnMapper.js';

import {
  parseSortRules,
  sortTransformedData,
  validateSortColumns,
} from '../../utils/transactionSortUtils.js';

// Schedule support
import { db } from '../../database/index.js';
import { scheduledReports } from '../../database/schemas/scheduledReports.schema.js';
import { eq } from 'drizzle-orm';
import { CronHelper } from '../../utils/cronHelper.js';
import { ReportScheduler } from '../../utils/reportScheduler.js';
import { ExcelGenerator } from '../../utils/excelGenerator.js';
import { S3Service } from '../../utils/s3Service.js';
import { v4 as uuidv4 } from 'uuid';

export class TransactionController {
  /**
   * Get transactions by date range with optional filters
   * @route GET /api/v1/reports/transactions
   * @query startDate, endDate, showFullCardNumber, showOnlyNegative, currency
   */
  static async getTransactions(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
        // Match By Optional Information filters
        policy,
        cardNumber,
        cardholder,
        driverId,
        unit,
        subFleet,
        odometerMin,
        odometerMax,
        otherInfos,
        purchaseItems,
        locationId,
        chain,
        city,
        cityExactMatch,
        stateProvince,
        country,
        contract,
        invoice,
        invoiceExactMatch,
        arNumber,
        funding,
      } = req.validatedQuery;

      logger.info('Fetching transactions with filters', {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
        policy,
        driverId,
        unit,
        userId: req.user?.id,
        userRole: req.user?.role,
      });

      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
        policy: policy as string,
        cardNumber: cardNumber as string,
        cardholder: cardholder as string,
        driverId: driverId as string,
        unit: unit as string,
        subFleet: subFleet as string,
        odometerMin: odometerMin as number,
        odometerMax: odometerMax as number,
        otherInfos: otherInfos as string,
        purchaseItems: purchaseItems as string,
        locationId: locationId as string,
        chain: chain as string,
        city: city as string,
        cityExactMatch: cityExactMatch as boolean,
        stateProvince: stateProvince as string,
        country: country as string,
        contract: contract as string,
        invoice: invoice as string,
        invoiceExactMatch: invoiceExactMatch as boolean,
        arNumber: arNumber as string,
        funding: funding as string,
      };

      const filteredTransactions = applyFilters(
        response.transactions,
        filterOptions
      );

      // Mask card numbers if needed
      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      res.status(200).json({
        success: true,
        data: processedTransactions,
        count: processedTransactions.length,
        totalCount: response.totalCount,
        filteredCount: processedTransactions.length,
        filters: {
          showFullCardNumber,
          showOnlyNegative,
          currency,
        },
        message: response.message,
      });
    } catch (error) {
      if (error && typeof error === 'object' && 'rawSoapResponse' in error) {
        logger.error('Raw SOAP response:', {
          raw: (error as any).rawSoapResponse,
        });
      }
      next(error);
    }
  }

 /**
   * Get transactions in Excel format
   * NOW WITH 3 MODES:
   * 1. IMMEDIATE (JSON) - Default behavior
   * 2. IMMEDIATE-SAVED (File + DB) - saveReport: true
   * 3. SCHEDULED (Cron) - reportName + frequency
   *
   * @route GET /api/v1/reports/transactions/excel-format
   */
  static async getTransactionsExcelFormat(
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
        showFullCardNumber,
        showOnlyNegative,
        currency,
        policy,
        cardNumber,
        cardholder,
        driverId,
        unit,
        subFleet,
        odometerMin,
        odometerMax,
        otherInfos,
        purchaseItems,
        locationId,
        chain,
        city,
        cityExactMatch,
        stateProvince,
        country,
        contract,
        invoice,
        invoiceExactMatch,
        arNumber,
        funding,
        columns,
        sortBy,
        // NEW: saveReport flag
        saveReport,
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
      // MODE 3: SCHEDULED
      // =====================================================
      if (isScheduleRequest) {
        logger.info('Processing schedule request (MODE 3: SCHEDULED)', {
          scheduleId,
          reportName,
          frequency,
          userId,
        });

        // Build filter options
        const filters: TransactionFilterOptions = {
          showFullCardNumber: showFullCardNumber as boolean,
          showOnlyNegative: showOnlyNegative as boolean,
          currency: currency as any,
          policy: policy as string,
          cardNumber: cardNumber as string,
          cardholder: cardholder as string,
          driverId: driverId as string,
          unit: unit as string,
          subFleet: subFleet as string,
          odometerMin: odometerMin as number,
          odometerMax: odometerMax as number,
          otherInfos: otherInfos as string,
          purchaseItems: purchaseItems as string,
          locationId: locationId as string,
          chain: chain as string,
          city: city as string,
          cityExactMatch: cityExactMatch as boolean,
          stateProvince: stateProvince as string,
          country: country as string,
          contract: contract as string,
          invoice: invoice as string,
          invoiceExactMatch: invoiceExactMatch as boolean,
          arNumber: arNumber as string,
          funding: funding as string,
        };

        const parsedWeeklyDays = weeklyDays
          ? (weeklyDays as string).split(',').map((d) => d.trim())
          : undefined;

        const selectedColumns = parseColumnNames(columns as string);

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
              reportType: 'build-custom-transaction',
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
              columns: selectedColumns as any,
              sortBy: sortBy as string,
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
            message: 'Schedule updated successfully',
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
            reportType: 'build-custom-transaction',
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
            columns: selectedColumns as any,
            sortBy: sortBy as string,
            viewFormat: (viewFormat as string) || 'Excel',
            nextRunAt,
          })
          .returning();

        await ReportScheduler.scheduleReport(newSchedule);

        res.status(201).json({
          success: true,
          message: 'Schedule created successfully',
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

      logger.info('Fetching transactions', {
        startDate,
        endDate,
        mode: saveReport ? 'IMMEDIATE-SAVED' : 'IMMEDIATE',
        userId,
      });

      const response = await WexTransactionService.getTransactionsByDateRange(
        startDate as string,
        endDate as string
      );

      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
        policy: policy as string,
        cardNumber: cardNumber as string,
        cardholder: cardholder as string,
        driverId: driverId as string,
        unit: unit as string,
        subFleet: subFleet as string,
        odometerMin: odometerMin as number,
        odometerMax: odometerMax as number,
        otherInfos: otherInfos as string,
        purchaseItems: purchaseItems as string,
        locationId: locationId as string,
        chain: chain as string,
        city: city as string,
        cityExactMatch: cityExactMatch as boolean,
        stateProvince: stateProvince as string,
        country: country as string,
        contract: contract as string,
        invoice: invoice as string,
        invoiceExactMatch: invoiceExactMatch as boolean,
        arNumber: arNumber as string,
        funding: funding as string,
      };

      const filteredTransactions = applyFilters(
        response.transactions,
        filterOptions
      );

      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      const selectedColumns = parseColumnNames(columns as string);
      let excelData = transformWithSelectedColumns(
        processedTransactions,
        selectedColumns
      );

      // Apply sorting if sortBy is provided
      if (sortBy) {
        try {
          const sortRules = parseSortRules(sortBy as string);
          validateSortColumns(sortRules, selectedColumns);
          excelData = sortTransformedData(excelData, sortRules);

          logger.info('Applied sorting to transaction data', {
            sortRules: sortRules
              .map((r) => `${r.column}:${r.order}`)
              .join(', '),
            dataCount: excelData.length,
          });
        } catch (sortError) {
          logger.warn('Failed to apply sorting, returning unsorted data', {
            error:
              sortError instanceof Error ? sortError.message : 'Unknown error',
            sortBy,
          });
        }
      }

      // =====================================================
      // MODE 2: IMMEDIATE-SAVED (File + DB)
      // =====================================================
      if (saveReport) {
        logger.info('Processing immediate-saved report (MODE 2)');

        const format = (viewFormat as string) || 'Excel';

        // Generate Excel file
        const excelBuffer = await ExcelGenerator.generateExcelBuffer({
          reportName: reportName || 'transaction_report',
          transactions: processedTransactions,
          columns: selectedColumns,
          startDate: startDate as string,
          endDate: endDate as string,
          sortedData: excelData,
        });

        // Generate filename
        const filename = ExcelGenerator.generateFilename(
          reportName || 'transaction_report',
          startDate as string,
          endDate as string
        );

        // Upload to S3
        const reportId = uuidv4();
        const s3Key = S3Service.generateReportKey(userId, reportId, filename);
        const { url } = await S3Service.uploadFile(s3Key, excelBuffer);

        logger.info('Report uploaded to S3', { s3Key, url });

        // Save to database (frequency = null marks as immediate-saved)
        await db.insert(scheduledReports).values({
          userId,
          reportName: reportName || `Transaction Report - ${new Date().toISOString()}`,
          reportType: 'build-custom-transaction',
          viewFormat: format,
          filters: filterOptions as any,
          columns: selectedColumns as any,
          sortBy: sortBy as string,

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

        logger.info('Immediate-saved report metadata saved to database');

        // Return file download
        res.status(201).json({
          success: true,
          message: 'Build Custom Transaction report generated and saved successfully',
          data: {
            reportName:
              reportName || `Build Custom Transaction Report - ${new Date().toISOString()}`,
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
      logger.info('Returning immediate JSON report (MODE 1)');

      res.status(200).json({
        success: true,
        data: excelData,
        count: excelData.length,
        format: 'excel',
        columns: selectedColumns,
        filters: filterOptions,
        sortBy: sortBy || null,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all scheduled reports for current user
   * @route GET /api/v1/reports/transactions/schedules
   */
  static async getSchedules(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const schedules = await db
        .select()
        .from(scheduledReports)
        .where(eq(scheduledReports.userId, userId));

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
   * Delete a scheduled report
   * @route DELETE /api/v1/reports/transactions/schedules/:scheduleId
   */
  static async deleteSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { scheduleId } = req.validatedParams;

      const result = await db
        .delete(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string))
        .returning();

      if (result.length === 0) {
        throw new AppError('Schedule not found', 404);
      }

      // Stop cron job
      ReportScheduler.stopJob(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Schedule deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Manually trigger a schedule now
   * @route POST /api/v1/reports/transactions/schedules/:scheduleId/run-now
   */
  static async runScheduleNow(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { scheduleId } = req.validatedParams;

      await ReportScheduler.triggerReportNow(scheduleId as string);

      res.status(200).json({
        success: true,
        message: 'Report execution triggered',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Pause/Resume a schedule
   * @route PATCH /api/v1/reports/transactions/schedules/:scheduleId/toggle
   */
  static async toggleSchedule(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { scheduleId } = req.validatedParams;

      const [currentSchedule] = await db
        .select()
        .from(scheduledReports)
        .where(eq(scheduledReports.id, scheduleId as string));

      if (!currentSchedule) {
        throw new AppError('Schedule not found', 404);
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
        message: `Schedule ${updatedSchedule.scheduleEnabled ? 'enabled' : 'paused'}`,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transactions with summary
   * @route GET /api/v1/reports/transactions/summary
   */
  static async getTransactionsWithSummary(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
        policy,
        cardNumber,
        cardholder,
        driverId,
        unit,
        subFleet,
        odometerMin,
        odometerMax,
        otherInfos,
        purchaseItems,
        locationId,
        chain,
        city,
        cityExactMatch,
        stateProvince,
        country,
        contract,
        invoice,
        invoiceExactMatch,
        arNumber,
        funding,
      } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new AppError('Invalid date format', 400);
      }

      logger.info('Fetching transactions with summary', {
        startDate,
        endDate,
        userId: req.user?.id,
      });

      const result = await WexTransactionService.getTransactionsWithSummary({
        startDate: start,
        endDate: end,
      });

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
        policy: policy as string,
        cardNumber: cardNumber as string,
        cardholder: cardholder as string,
        driverId: driverId as string,
        unit: unit as string,
        subFleet: subFleet as string,
        odometerMin: odometerMin as number,
        odometerMax: odometerMax as number,
        otherInfos: otherInfos as string,
        purchaseItems: purchaseItems as string,
        locationId: locationId as string,
        chain: chain as string,
        city: city as string,
        cityExactMatch: cityExactMatch as boolean,
        stateProvince: stateProvince as string,
        country: country as string,
        contract: contract as string,
        invoice: invoice as string,
        invoiceExactMatch: invoiceExactMatch as boolean,
        arNumber: arNumber as string,
        funding: funding as string,
      };

      const filteredTransactions = applyFilters(
        result.transactions,
        filterOptions
      );

      // Mask card numbers
      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      // Recalculate summary for filtered data
      const filteredSummary = {
        ...result.summary,
        totalTransactions: processedTransactions.length,
        totalAmount: processedTransactions.reduce(
          (sum, t) => sum + t.fundedTotal,
          0
        ),
      };

      res.status(200).json({
        success: true,
        data: {
          transactions: processedTransactions,
          summary: filteredSummary,
        },
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get today's transactions
   * @route GET /api/v1/reports/transactions/today
   */
  static async getTodayTransactions(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info("Fetching today's transactions", {
        userId: req.user?.id,
      });

      const response = await WexTransactionService.getTodayTransactions();

      res.status(200).json({
        success: true,
        data: response.transactions,
        count: response.totalCount,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transactions for a specific month
   * @route GET /api/v1/reports/transactions/month/:year/:month
   */
  static async getMonthTransactions(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { year, month } = req.validatedParams;
      const { showFullCardNumber, showOnlyNegative, currency } =
        req.validatedQuery || {};

      const yearNum = parseInt(year as string);
      const monthNum = parseInt(month as string);

      logger.info('Fetching month transactions', {
        year: yearNum,
        month: monthNum,
        userId: req.user?.id,
      });

      const response = await WexTransactionService.getMonthTransactions(
        yearNum,
        monthNum
      );

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const filteredTransactions = applyFilters(
        response.transactions,
        filterOptions
      );

      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      res.status(200).json({
        success: true,
        data: processedTransactions,
        count: processedTransactions.length,
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transactions by card number
   * @route GET /api/v1/reports/transactions/card/:cardNumber
   */
  static async getTransactionsByCard(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { cardNumber } = req.validatedParams;
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
      } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Fetching transactions by card', {
        cardNumber: maskCardNumber(cardNumber as string),
        userId: req.user?.id,
      });

      const transactions = await WexTransactionService.getTransactionsByCard(
        cardNumber as string,
        { startDate: start, endDate: end }
      );

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const filteredTransactions = applyFilters(transactions, filterOptions);

      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      res.status(200).json({
        success: true,
        data: processedTransactions,
        count: processedTransactions.length,
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transactions by location
   * @route GET /api/v1/reports/transactions/location/:locationId
   */
  static async getTransactionsByLocation(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { locationId } = req.validatedParams;
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
      } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Fetching transactions by location', {
        locationId,
        userId: req.user?.id,
      });

      const transactions =
        await WexTransactionService.getTransactionsByLocation(
          locationId as string,
          { startDate: start, endDate: end }
        );

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const filteredTransactions = applyFilters(transactions, filterOptions);

      const processedTransactions = filteredTransactions.map((trans) => ({
        ...trans,
        cardNumber: showFullCardNumber
          ? trans.cardNumber
          : maskCardNumber(trans.cardNumber),
      }));

      res.status(200).json({
        success: true,
        data: processedTransactions,
        count: processedTransactions.length,
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transactions grouped by date
   * @route GET /api/v1/reports/transactions/grouped
   */
  static async getTransactionsGroupedByDate(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
      } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Fetching grouped transactions', {
        userId: req.user?.id,
      });

      const grouped = await WexTransactionService.getTransactionsGroupedByDate({
        startDate: start,
        endDate: end,
      });

      // Apply filters to each group
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const groupedObject: { [key: string]: any[] } = {};
      grouped.forEach((transactions, date) => {
        const filtered = applyFilters(transactions, filterOptions);
        const processed = filtered.map((trans) => ({
          ...trans,
          cardNumber: showFullCardNumber
            ? trans.cardNumber
            : maskCardNumber(trans.cardNumber),
        }));

        if (processed.length > 0) {
          groupedObject[date] = processed;
        }
      });

      res.status(200).json({
        success: true,
        data: groupedObject,
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Calculate fuel statistics
   * @route GET /api/v1/reports/transactions/fuel-stats
   */
  static async getFuelStatistics(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { startDate, endDate, showOnlyNegative, currency } =
        req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Fetching fuel statistics', {
        userId: req.user?.id,
      });

      const response = await WexTransactionService.getTransactions({
        startDate: start,
        endDate: end,
      });

      if (!response.success) {
        throw new AppError('Failed to fetch transactions', 500);
      }

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const filteredTransactions = applyFilters(
        response.transactions,
        filterOptions
      );

      const fuelStats =
        WexTransactionService.calculateTotalFuel(filteredTransactions);

      // Convert Map to object
      const byFuelType: { [key: string]: any } = {};
      fuelStats.byFuelType.forEach((stats, fuelType) => {
        byFuelType[fuelType] = stats;
      });

      res.status(200).json({
        success: true,
        data: {
          totalGallons: fuelStats.totalGallons,
          totalCost: fuelStats.totalCost,
          averagePPU: fuelStats.averagePPU,
          byFuelType,
        },
        filters: filterOptions,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Export transactions to CSV
   * @route GET /api/v1/reports/transactions/export/csv
   */
  static async exportTransactionsCSV(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        startDate,
        endDate,
        showFullCardNumber,
        showOnlyNegative,
        currency,
      } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Exporting transactions to CSV', {
        userId: req.user?.id,
      });

      const response = await WexTransactionService.getTransactions({
        startDate: start,
        endDate: end,
      });

      if (!response.success) {
        throw new AppError('Failed to fetch transactions', 500);
      }

      // Apply filters
      const filterOptions: TransactionFilterOptions = {
        showFullCardNumber: showFullCardNumber as boolean,
        showOnlyNegative: showOnlyNegative as boolean,
        currency: currency as any,
      };

      const filteredTransactions = applyFilters(
        response.transactions,
        filterOptions
      );

      // Transform to Excel format for CSV export
      const excelData = transformTransactionsToExcel(
        filteredTransactions,
        filterOptions
      );

      // Convert to CSV
      const headers = [
        'Driver Name',
        'Unit',
        'Transaction ID',
        'Transaction Time',
        'Card Number',
        'Transaction Date',
        'Location Name',
        'Location City',
        'Location State/Province',
        'Product Code',
        'Price Per Unit',
        'Quantity',
        'PST Amount',
        'Total EX GST',
        'GST Amount',
        'HST Amount',
        'QST Amount',
        'Amount',
      ].join(',');

      const rows = excelData.map((row) =>
        [
          row.driverName,
          row.unit,
          row.transactionId,
          row.transactionTime,
          row.cardNumber,
          row.transactionDate,
          row.locationName,
          row.locationCity,
          row.locationState,
          row.productCode,
          row.pricePerUnit,
          row.quantity,
          row.pstAmount,
          row.totalExGst,
          row.gstAmount,
          row.hstAmount,
          row.qstAmount,
          row.amount,
        ].join(',')
      );

      const csv = `${headers}\n${rows.join('\n')}`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=transactions_${startDate}_${endDate}.csv`
      );
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transaction by ID
   * @route GET /api/v1/reports/transactions/:transactionId
   */
  static async getTransactionById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { transactionId } = req.validatedParams;
      const { startDate, endDate, showFullCardNumber } = req.validatedQuery;

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      logger.info('Fetching transaction by ID', {
        transactionId,
        userId: req.user?.id,
      });

      const response = await WexTransactionService.getTransactions({
        startDate: start,
        endDate: end,
      });

      if (!response.success) {
        throw new AppError('Failed to fetch transactions', 500);
      }

      const transaction = response.transactions.find(
        (t) => t.transactionId === transactionId
      );

      if (!transaction) {
        throw new AppError('Transaction not found', 404);
      }

      // Mask card number if needed
      const processedTransaction = {
        ...transaction,
        cardNumber: showFullCardNumber
          ? transaction.cardNumber
          : maskCardNumber(transaction.cardNumber),
      };

      res.status(200).json({
        success: true,
        data: processedTransaction,
      });
    } catch (error) {
      next(error);
    }
  }
}
