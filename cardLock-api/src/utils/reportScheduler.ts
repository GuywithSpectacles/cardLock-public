// src/services/reportService/reportScheduler.ts

import cron from 'node-cron';
import { logger } from '../.../../config/logger.js';
import { ScheduledReportService } from '../services/soapService/reports/getMCTransExtLocV2/scheduledReportService.js';
import { ScheduledReport } from '../.../../database/schemas/scheduledReports.schema.js';
import { parseSortRules, sortTransformedData } from './transactionSortUtils.js';
import { transformWithSelectedColumns } from './columnMapper.js';
import {
  FuelTaxReportGenerator,
  ViewFormatType,
} from './fuelTaxReportGenerator.js';
import {
  generateFuelTaxReport,
  FuelTaxFilterOptions,
} from './fuelTaxReportMapper.js';
import { DealerViewFormatType } from '../utils/dealerTransactionReportGenerator.js';
import type {
  InclusiveCanadianFuelTaxFilterOptions,
  InclusiveCanadianFuelTaxReportData,
} from './inclusiveCanadianFuelTaxMapper.js';
import { InclusiveCanadianFuelTaxGenerator } from './inclusiveCanadianFuelTaxGenerator.js';

export class ReportScheduler {
  private static jobs = new Map<string, cron.ScheduledTask>();
  private static isInitialized = false;

  /**
   * Initialize the scheduler and start all active jobs
   */
  static async initialize(): Promise<void> {
    try {
      if (this.isInitialized) {
        logger.warn('Report scheduler already initialized');
        return;
      }

      logger.info('Initializing Report Scheduler');

      // Load all active scheduled reports
      const activeReports =
        await ScheduledReportService.getActiveScheduledReports();

      logger.info(`Found ${activeReports.length} active scheduled reports`);

      // Schedule each report
      for (const report of activeReports) {
        await this.scheduleReport(report);
      }

      this.isInitialized = true;

      logger.info('Report Scheduler initialized successfully', {
        activeJobs: this.jobs.size,
      });
    } catch (error) {
      logger.error('Failed to initialize Report Scheduler', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // src/utils/reportScheduler.ts

  static async scheduleReport(report: ScheduledReport): Promise<void> {
    try {
      // Stop existing job if any
      this.stopJob(report.id);

      // ✅ Skip scheduling if cronExpression is null (immediate-saved reports)
      if (!report.cronExpression || report.cronExpression === '') {
        logger.info('Report has no cron expression, skipping scheduling', {
          reportId: report.id,
          reportName: report.reportName,
        });
        return;
      }

      logger.info('Scheduling report', {
        reportId: report.id,
        reportName: report.reportName,
        cronExpression: report.cronExpression,
        timezone: report.timezone,
      });

      const task = cron.schedule(
        report.cronExpression,
        async () => {
          logger.info('Cron job triggered', {
            reportId: report.id,
            reportName: report.reportName,
          });

          try {
            await this.executeScheduledReport(report.id);
          } catch (error) {
            logger.error('Failed to execute scheduled report in cron job', {
              reportId: report.id,
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        },
        {
          scheduled: true,
          timezone: report.timezone,
        }
      );

      this.jobs.set(report.id, task);

      logger.info('Report scheduled successfully', {
        reportId: report.id,
        reportName: report.reportName,
      });
    } catch (error) {
      logger.error('Failed to schedule report', {
        reportId: report.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * Reschedule a report (when updated)
   */
  static async rescheduleReport(report: ScheduledReport): Promise<void> {
    logger.info('Rescheduling report', {
      reportId: report.id,
      reportName: report.reportName,
    });

    await this.scheduleReport(report);
  }

  /**
   * Stop a scheduled job
   */
  static stopJob(reportId: string): void {
    const existingJob = this.jobs.get(reportId);

    if (existingJob) {
      existingJob.stop();
      this.jobs.delete(reportId);

      logger.info('Stopped scheduled job', { reportId });
    }
  }

  /**
   * Stop all scheduled jobs
   */
  static stopAllJobs(): void {
    logger.info('Stopping all scheduled jobs', {
      count: this.jobs.size,
    });

    this.jobs.forEach((job, reportId) => {
      job.stop();
      logger.debug('Stopped job', { reportId });
    });

    this.jobs.clear();
    this.isInitialized = false;

    logger.info('All scheduled jobs stopped');
  }

  /**
   * Get scheduler status
   */
  static getStatus(): {
    isInitialized: boolean;
    activeJobs: number;
    jobIds: string[];
  } {
    return {
      isInitialized: this.isInitialized,
      activeJobs: this.jobs.size,
      jobIds: Array.from(this.jobs.keys()),
    };
  }

  /**
   * Check if a report is scheduled
   */
  static isScheduled(reportId: string): boolean {
    return this.jobs.has(reportId);
  }

  /**
   * Execute a scheduled report (main logic)
   */
  static async executeScheduledReport(reportId: string): Promise<void> {
    try {
      const { db } = await import('../.../../database/index.js');
      const { scheduledReports } = await import(
        '../.../../database/schemas/scheduledReports.schema.js'
      );
      const { eq } = await import('drizzle-orm');
      const { WexTransactionService } = await import(
        '../services/soapService/reports/getMCTransExtLocV2/transactionService.js'
      );
      const { applyFilters } = await import('../utils/transactionUtils.js');
      const { maskCardNumber } = await import('../utils/transactionUtils.js');
      const { ExcelGenerator } = await import('./excelGenerator.js');
      const { S3Service } = await import('../utils/s3Service.js');
      const { CronHelper } = await import('../utils/cronHelper.js');
      const { emailService } = await import('../utils/emailService.js');

      // Get report config
      const [report] = await db
        .select()
        .from(scheduledReports)
        .where(eq(scheduledReports.id, reportId));

      if (!report) {
        throw new Error('Scheduled report not found');
      }

      if (!report.scheduleEnabled) {
        logger.info('Scheduled report is disabled, skipping', { reportId });
        return;
      }

      // Determine report type
      const reportType = report.reportType || 'build-custom-transaction';

      if (reportType === 'fuel-tax') {
        // ===== FUEL TAX REPORT EXECUTION =====
        logger.info('Executing scheduled fuel tax report', {
          reportId,
          reportName: report.reportName,
        });

        const frequency = report.frequency ?? ''; // Use an empty string as a default value if report.frequency is null

        // Calculate date range
        const { startDate, endDate } = this.calculateDateRange(frequency);

        // Fetch transactions
        const response = await WexTransactionService.getTransactionsByDateRange(
          startDate.toISOString(),
          endDate.toISOString()
        );

        // Generate fuel tax report
        const reportData = generateFuelTaxReport(
          response.transactions,
          report.filters as FuelTaxFilterOptions,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0]
        );

        // Generate report in specified format
        const viewFormat = (report.viewFormat as ViewFormatType) || 'Excel';
        const reportBuffer = await FuelTaxReportGenerator.generateReport({
          reportData,
          viewFormat,
        });

        // Generate filename
        const filename = FuelTaxReportGenerator.generateFilename(
          report.reportName,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          viewFormat
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer)
        );

        logger.info('Fuel tax report uploaded to S3', {
          reportId,
          s3Key,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: startDate.toISOString().split('T')[0],
              endDate: endDate.toISOString().split('T')[0],
              transactionCount: reportData.totalRecords,
              expiresIn: '7 days',
            });
            logger.info('Fuel tax report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
            });
          } catch (emailErr) {
            logger.error('Failed to send fuel tax report email', {
              to: report.emailAddress,
              error:
                emailErr instanceof Error ? emailErr.message : 'Unknown error',
            });
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info('Scheduled fuel tax report executed successfully', {
          reportId,
          reportName: report.reportName,
          nextRunAt,
        });

        return; // Exit early for fuel tax
      }

      if (reportType === 'inclusive-canadian-fuel-tax') {
        logger.info('Executing scheduled Inclusive Canadian Fuel Tax report', {
          reportId,
          reportName: report.reportName,
        });

        const frequency = report.frequency ?? '';
        const { startDate, endDate } = this.calculateDateRange(frequency);

        // Fetch transactions
        const response = await WexTransactionService.getTransactionsByDateRange(
          startDate.toISOString(),
          endDate.toISOString()
        );

        // Dynamically import the report generator
        const { generateInclusiveCanadianFuelTaxReport } = await import(
          './inclusiveCanadianFuelTaxMapper.js'
        );

        // Generate report data
        const reportData: InclusiveCanadianFuelTaxReportData =
          generateInclusiveCanadianFuelTaxReport(
            response.transactions,
            report.filters as InclusiveCanadianFuelTaxFilterOptions,
            startDate.toISOString().split('T')[0],
            endDate.toISOString().split('T')[0]
          );

        // Import report generator for output formatting
        const { InclusiveCanadianFuelTaxGenerator } = await import(
          './inclusiveCanadianFuelTaxGenerator.js'
        );

        const viewFormat = (report.viewFormat as string) || 'Excel';
        const reportBuffer =
          await InclusiveCanadianFuelTaxGenerator.generateReport({
            reportData,
            viewFormat: viewFormat as ViewFormatType,
          });

        // Generate filename
        const filename = InclusiveCanadianFuelTaxGenerator.generateFilename(
          report.reportName,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          report.viewFormat as ViewFormatType
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer)
        );

        logger.info('Inclusive Canadian Fuel Tax report uploaded to S3', {
          reportId,
          s3Key,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: startDate.toISOString().split('T')[0],
              endDate: endDate.toISOString().split('T')[0],
              transactionCount:
                reportData.totalRecords ?? reportData.byState.length ?? 0,
              expiresIn: '7 days',
            });
            logger.info('Inclusive Canadian Fuel Tax report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
            });
          } catch (emailErr) {
            logger.error(
              'Failed to send Inclusive Canadian Fuel Tax report email',
              {
                to: report.emailAddress,
                error:
                  emailErr instanceof Error
                    ? emailErr.message
                    : 'Unknown error',
              }
            );
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info(
          'Scheduled Inclusive Canadian Fuel Tax report executed successfully',
          {
            reportId,
            reportName: report.reportName,
            nextRunAt,
          }
        );

        return;
      }

      if (reportType === 'dealer-transaction') {
        // ===== DEALER TRANSACTION REPORT EXECUTION =====
        logger.info('Executing scheduled dealer transaction report', {
          reportId,
          reportName: report.reportName,
        });

        const frequency = report.frequency ?? '';
        const { startDate, endDate } = this.calculateDateRange(frequency);

        // Fetch transactions
        const response = await WexTransactionService.getTransactionsByDateRange(
          startDate.toISOString(),
          endDate.toISOString()
        );

        // ✅ Fetch carrier names
        const { WexCarrierService } = await import(
          '../services/soapService/reports/getCarrierInfo/carrierService.js'
        );
        const carrierResponse = await WexCarrierService.getCarriers();
        const carrierNameMap = new Map<string, string>();
        carrierResponse.carriers.forEach((carrier) => {
          carrierNameMap.set(carrier.carrierId, carrier.name);
        });

        // Generate report
        const { generateDealerTransactionReport } = await import(
          '../utils/dealerTransactionMapper.js'
        );
        const reportData = await generateDealerTransactionReport(
          response.transactions,
          report.filters as any,
          carrierNameMap
        );

        // Generate Excel (or CSV based on viewFormat)
        const { DealerTransactionReportGenerator } = await import(
          '../utils/dealerTransactionReportGenerator.js'
        );
        const viewFormat =
          (report.viewFormat as DealerViewFormatType) || 'Excel';
        const reportBuffer =
          await DealerTransactionReportGenerator.generateReport({
            reportData,
            viewFormat,
          });

        const filename = DealerTransactionReportGenerator.generateFilename(
          report.reportName,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          viewFormat
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer)
        );

        // Send email if configured
        if (report.emailAddress) {
          await emailService.sendScheduledReport({
            to: report.emailAddress,
            reportName: report.reportName,
            downloadUrl: url,
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
            transactionCount: reportData.length,
            expiresIn: '7 days',
          });
        }

        // Update status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info(
          'Scheduled dealer transaction report executed successfully'
        );
        return;
      }

      if (reportType === 'card-status') {
        // ===== CARD STATUS REPORT EXECUTION =====
        logger.info('Executing scheduled Card Status report', {
          reportId,
          reportName: report.reportName,
        });

        // Import services
        const { WexCardStatusService } = await import(
          '../services/soapService/reports/cardStatus/cardStatusService.js'
        );
        const { WexCarrierService } = await import(
          '../services/soapService/reports/getCarrierInfo/carrierService.js'
        );
        const { CardStatusReportGenerator } = await import(
          '../utils/cardStatusReportGenerator.js'
        );
        const { generateCardStatusReport } = await import(
          '../utils/cardStatusMapper.js'
        );

        // Fetch card summaries
        const cardSummariesResponse =
          await WexCardStatusService.getCardSummaries(report.filters?.status);

        // Initialize empty report data
        let reportData: any = {
          carrierName: '',
          carrierId: '',
          status: report.filters?.status || 'All',
          totalRecords: 0,
          cards: [],
        };

        if (cardSummariesResponse.cards.length === 0) {
          logger.info('No cards found for scheduled Card Status report', {
            reportId,
            status: report.filters?.status,
          });
          // reportData stays empty
        } else {
          // Cards found - proceed with normal report generation
          logger.info(
            `Found ${cardSummariesResponse.cards.length} cards to process`
          );

          // Fetch detailed data for all cards AND carrier info
          const [cardDataMap, carrierResponse] = await Promise.all([
            WexCardStatusService.getCardStatusDataBatch(
              cardSummariesResponse.cards,
              10
            ),
            WexCarrierService.getCarriers(),
          ]);

          // Get first carrier (or primary carrier)
          const carrierInfo =
            carrierResponse.carriers.length > 0
              ? carrierResponse.carriers[0]
              : null;

          if (!carrierInfo) {
            logger.warn(
              'No carrier information found for scheduled Card Status report'
            );
          }

          // ✅ REMOVED: Policy API call (not needed - policyNumber comes from CardSummary)
          // We don't need policy descriptions for this report
          const emptyPolicyMap = new Map();

          // Generate report with carrier info
          reportData = await generateCardStatusReport(
            cardDataMap,
            carrierInfo, // ✅ Pass single CarrierInfo object
            emptyPolicyMap, // Empty map since we don't need policy descriptions
            report.filters?.status
          );

          logger.info('Card Status report data generated', {
            totalRecords: reportData.totalRecords,
            carrierName: reportData.carrierName,
          });
        }

        // Generate report in specified format
        const viewFormat = (report.viewFormat as any) || 'Excel';
        const reportBuffer = await CardStatusReportGenerator.generateReport({
          reportData,
          viewFormat,
        });

        // Generate filename
        const filename = CardStatusReportGenerator.generateFilename(
          report.reportName,
          viewFormat
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );

        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer,
          CardStatusReportGenerator.getContentType(viewFormat)
        );

        logger.info('Card Status report uploaded to S3', {
          reportId,
          s3Key,
          isEmpty: reportData.totalRecords === 0,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: new Date().toISOString().split('T')[0],
              endDate: new Date().toISOString().split('T')[0],
              transactionCount: reportData.totalRecords,
              expiresIn: '7 days',
            });
            logger.info('Card Status report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
              isEmpty: reportData.totalRecords === 0,
            });
          } catch (emailErr) {
            logger.error('Failed to send Card Status report email', {
              to: report.emailAddress,
              error:
                emailErr instanceof Error ? emailErr.message : 'Unknown error',
            });
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info('Scheduled Card Status report executed successfully', {
          reportId,
          reportName: report.reportName,
          nextRunAt,
          isEmpty: reportData.totalRecords === 0,
        });

        return; // Exit early for card-status
      }

      // Replace the reject-transaction section in reportScheduler.ts with this:

      if (reportType === 'reject-transaction') {
        // ===== REJECT TRANSACTION REPORT EXECUTION =====
        logger.info('Executing scheduled Reject Transaction report', {
          reportId,
          reportName: report.reportName,
        });

        const frequency = report.frequency ?? '';
        const { startDate, endDate } = this.calculateDateRange(frequency);

        // ✅ FIXED: Import from correct path (getTranRejects, not getChildTranRejects)
        const { WexRejectTransactionService } = await import(
          '../services/soapService/reports/getTranRejects/rejectTransactionService.js'
        );

        const rejectResponse =
          await WexRejectTransactionService.getRejectTransactionsByDateRange(
            startDate.toISOString(),
            endDate.toISOString()
          );

        // ✅ FIXED: Import from correct path (getCardSummaries, not getCardSummariesV2)
        const { WexCardSummaryService } = await import(
          '../services/soapService/reports/getCardSummaries/cardSummaryService.js'
        );
        const { WexCarrierService } = await import(
          '../services/soapService/reports/getCarrierInfo/carrierService.js'
        );
        const { WexPolicyService } = await import(
          '../services/soapService/reports/getPolicyDescriptions/policyService.js'
        );

        logger.info('Fetching enrichment data for reject transactions');
        const [cardMap, carrierResponse, policyResponse] = await Promise.all([
          WexCardSummaryService.getCardSummariesMap(),
          WexCarrierService.getCarriers(),
          WexPolicyService.getPolicies(),
        ]);

        // ✅ Get first carrier (or primary carrier) - matches immediate report logic
        const carrierInfo =
          carrierResponse.carriers.length > 0
            ? carrierResponse.carriers[0]
            : null;

        if (!carrierInfo) {
          logger.warn('No carrier information found for scheduled report');
        }

        // Build policy map
        const policyMap = new Map();
        policyResponse.policies.forEach((policy: any) => {
          policyMap.set(policy.policyNumber, policy);
        });

        // Generate report
        const { generateRejectTransactionReport } = await import(
          '../utils/rejectTransactionMapper.js'
        );

        // ✅ FIXED: Pass carrierInfo (single object) instead of carrierMap
        const reportData = await generateRejectTransactionReport(
          rejectResponse.rejects,
          cardMap,
          carrierInfo, // ✅ Changed from carrierMap to carrierInfo
          policyMap,
          report.filters as any,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0]
        );

        logger.info('Reject Transaction report data generated', {
          totalRecords: reportData.totalRecords,
          carrierName: reportData.carrierName,
          carrierId: reportData.carrierId,
        });

        // Generate report in specified format
        const { RejectTransactionGenerator } = await import(
          '../utils/rejectTransactionGenerator.js'
        );
        const viewFormat = (report.viewFormat as any) || 'Excel';
        const reportBuffer = await RejectTransactionGenerator.generateReport({
          reportData,
          viewFormat,
        });

        // Generate filename
        const filename = RejectTransactionGenerator.generateFilename(
          report.reportName,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          viewFormat
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer)
        );

        logger.info('Reject Transaction report uploaded to S3', {
          reportId,
          s3Key,
          totalRecords: reportData.totalRecords,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: startDate.toISOString().split('T')[0],
              endDate: endDate.toISOString().split('T')[0],
              transactionCount: reportData.totalRecords,
              expiresIn: '7 days',
            });
            logger.info('Reject Transaction report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
            });
          } catch (emailErr) {
            logger.error('Failed to send Reject Transaction report email', {
              to: report.emailAddress,
              error:
                emailErr instanceof Error ? emailErr.message : 'Unknown error',
            });
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info(
          'Scheduled Reject Transaction report executed successfully',
          {
            reportId,
            reportName: report.reportName,
            nextRunAt,
            totalRecords: reportData.totalRecords,
          }
        );

        return; // Exit early for reject-transaction
      }

      if (reportType === 'volume-by-state-province') {
        // ===== STATE/PROVINCE VOLUME SUMMARY REPORT EXECUTION =====
        logger.info('Executing scheduled State/Province Volume report', {
          reportId,
          reportName: report.reportName,
        });

        const frequency = report.frequency ?? '';
        const { startDate, endDate } = this.calculateDateRange(frequency);

        // Fetch transactions
        const response = await WexTransactionService.getTransactionsByDateRange(
          startDate.toISOString(),
          endDate.toISOString()
        );

        // Fetch carrier names
        const { WexCarrierService } = await import(
          '../services/soapService/reports/getCarrierInfo/carrierService.js'
        );
        const carrierResponse = await WexCarrierService.getCarriers();
        const carrierNameMap = new Map<string, string>();
        carrierResponse.carriers.forEach((carrier: any) => {
          carrierNameMap.set(carrier.carrierId, carrier.name);
        });

        // Generate report
        const { generateStateProvinceVolumeReport } = await import(
          '../utils/stateProvinceVolumeMapper.js'
        );

        const reportData = generateStateProvinceVolumeReport(
          response.transactions,
          report.filters as any,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          carrierNameMap
        );

        // Generate report in specified format
        const { StateProvinceVolumeReportGenerator } = await import(
          '../utils/stateProvinceVolumeReportGenerator.js'
        );
        const viewFormat = (report.viewFormat as any) || 'Excel';
        const reportBuffer =
          await StateProvinceVolumeReportGenerator.generateReport({
            reportData,
            viewFormat,
          });

        // Generate filename
        const filename = StateProvinceVolumeReportGenerator.generateFilename(
          report.reportName,
          startDate.toISOString().split('T')[0],
          endDate.toISOString().split('T')[0],
          viewFormat
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          reportBuffer instanceof Buffer
            ? reportBuffer
            : Buffer.from(reportBuffer),
          StateProvinceVolumeReportGenerator.getContentType(viewFormat)
        );

        logger.info('State/Province Volume report uploaded to S3', {
          reportId,
          s3Key,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: startDate.toISOString().split('T')[0],
              endDate: endDate.toISOString().split('T')[0],
              transactionCount: reportData.totalRecords,
              expiresIn: '7 days',
            });
            logger.info('State/Province Volume report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
            });
          } catch (emailErr) {
            logger.error('Failed to send State/Province Volume report email', {
              to: report.emailAddress,
              error:
                emailErr instanceof Error ? emailErr.message : 'Unknown error',
            });
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info(
          'Scheduled State/Province Volume report executed successfully',
          {
            reportId,
            reportName: report.reportName,
            nextRunAt,
          }
        );

        return; // Exit early for volume-by-state-province
      }

      if (reportType === 'fixed-card-export') {
        // ===== FIXED CARD EXPORT REPORT EXECUTION =====
        logger.info('Executing scheduled Fixed Card Export report', {
          reportId,
          reportName: report.reportName,
        });

        // Get createdSince from filters or calculate based on frequency
        const createdSince =
          report.filters?.createdSince ||
          this.calculateCreatedSinceDate(report.frequency ?? '');

        // Step 1: Fetch card descriptions
        const { WexFixedCardService } = await import(
          '../services/soapService/reports/fixedCard/fixedCardService.js'
        );

        const cardDescriptionsResponse =
          await WexFixedCardService.getCardDescriptions(createdSince);

        // Import utilities
        const { generateEmptyCSV } = await import(
          '../utils/fixedCardMapper.js'
        );
        const { FixedCardReportGenerator } = await import(
          '../utils/fixedCardReportGenerator.js'
        );

        let reportData: any[] = [];

        if (cardDescriptionsResponse.cards.length === 0) {
          logger.info('No cards found for scheduled Fixed Card Export report', {
            reportId,
            createdSince,
          });

          // ✅ Generate empty CSV with column headers only
          const emptyCSV = generateEmptyCSV();

          // Upload empty CSV to S3
          const filename = FixedCardReportGenerator.generateFilename(
            report.reportName,
            createdSince
          );

          const s3Key = S3Service.generateReportKey(
            report.userId,
            report.id,
            filename
          );

          const { url } = await S3Service.uploadFile(
            s3Key,
            Buffer.from(emptyCSV),
            FixedCardReportGenerator.getContentType()
          );

          logger.info('Empty Fixed Card Export CSV uploaded to S3', {
            reportId,
            s3Key,
          });

          // Send email with empty report
          if (report.emailAddress) {
            try {
              await emailService.sendScheduledReport({
                to: report.emailAddress,
                reportName: report.reportName,
                downloadUrl: url,
                startDate: createdSince,
                endDate: new Date().toISOString().split('T')[0],
                transactionCount: 0, // No cards found
                expiresIn: '7 days',
              });
              logger.info('Fixed Card Export empty report email sent', {
                to: report.emailAddress,
                reportName: report.reportName,
              });
            } catch (emailErr) {
              logger.error('Failed to send Fixed Card Export report email', {
                to: report.emailAddress,
                error:
                  emailErr instanceof Error
                    ? emailErr.message
                    : 'Unknown error',
              });
            }
          }

          // Update report status
          const nextRunAt = report.cronExpression
            ? CronHelper.calculateNextRunDate(
                report.cronExpression,
                report.timezone
              )
            : null;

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

          logger.info(
            'Scheduled Fixed Card Export report executed successfully (empty)',
            {
              reportId,
              reportName: report.reportName,
              nextRunAt,
            }
          );

          return; // Exit early - empty report handled
        }

        // Cards found - proceed with normal report generation
        logger.info(
          `Found ${cardDescriptionsResponse.cards.length} cards to process`
        );

        // Step 2: Fetch detailed data for all cards (in batches)
        const cardNumbers = cardDescriptionsResponse.cards.map(
          (c) => c.cardNumber
        );
        const cardDataMap = await WexFixedCardService.getFixedCardDataBatch(
          cardNumbers,
          10
        );

        // Step 3: Fetch policies
        const { WexPolicyService } = await import(
          '../services/soapService/reports/getPolicyDescriptions/policyService.js'
        );
        const policyResponse = await WexPolicyService.getPolicies();
        const policyMap = new Map();
        policyResponse.policies.forEach((policy: any) => {
          policyMap.set(policy.policyNumber, policy);
        });

        // Step 4: Generate report
        const { generateFixedCardReport } = await import(
          '../utils/fixedCardMapper.js'
        );
        reportData = await generateFixedCardReport(cardDataMap, policyMap);

        // Step 5: Generate CSV
        const reportBuffer = await FixedCardReportGenerator.generateReport({
          reportData,
        });

        // Generate filename
        const filename = FixedCardReportGenerator.generateFilename(
          report.reportName,
          createdSince
        );

        // Upload to S3
        const s3Key = S3Service.generateReportKey(
          report.userId,
          report.id,
          filename
        );
        const { url } = await S3Service.uploadFile(
          s3Key,
          Buffer.from(reportBuffer),
          FixedCardReportGenerator.getContentType()
        );

        logger.info('Fixed Card Export report uploaded to S3', {
          reportId,
          s3Key,
        });

        // Send email if configured
        if (report.emailAddress) {
          try {
            await emailService.sendScheduledReport({
              to: report.emailAddress,
              reportName: report.reportName,
              downloadUrl: url,
              startDate: createdSince,
              endDate: new Date().toISOString().split('T')[0],
              transactionCount: reportData.length,
              expiresIn: '7 days',
            });
            logger.info('Fixed Card Export report email sent', {
              to: report.emailAddress,
              reportName: report.reportName,
            });
          } catch (emailErr) {
            logger.error('Failed to send Fixed Card Export report email', {
              to: report.emailAddress,
              error:
                emailErr instanceof Error ? emailErr.message : 'Unknown error',
            });
          }
        }

        // Update report status
        const nextRunAt = report.cronExpression
          ? CronHelper.calculateNextRunDate(
              report.cronExpression,
              report.timezone
            )
          : null;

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

        logger.info(
          'Scheduled Fixed Card Export report executed successfully',
          {
            reportId,
            reportName: report.reportName,
            nextRunAt,
          }
        );

        return; // Exit early for fixed-card-export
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

      // Calculate date range based on frequency
      const { startDate, endDate } = this.calculateDateRange(
        report.frequency ?? ''
      );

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

      // Transform transactions to Excel format
      const columnsToUse = report.columns ?? [];
      let transformedData = transformWithSelectedColumns(
        processedTransactions,
        columnsToUse
      );

      // Apply sorting if configured
      if (report.sortBy) {
        try {
          const sortRules = parseSortRules(report.sortBy);
          transformedData = sortTransformedData(transformedData, sortRules);

          logger.info('Applied sorting to scheduled report', {
            reportId,
            sortRules: sortRules
              .map((r) => `${r.column}:${r.order}`)
              .join(', '),
          });
        } catch (error) {
          logger.warn('Failed to apply sorting, continuing without sort', {
            reportId,
            error: error instanceof Error ? error.message : 'Unknown error',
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
        sortedData: transformedData, // NEW: Pass pre-sorted data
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
      if (report.emailAddress) {
        try {
          await emailService.sendScheduledReport({
            to: report.emailAddress,
            reportName: report.reportName,
            downloadUrl: url,
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
            transactionCount: processedTransactions.length,
            expiresIn: '7 days',
          });
          logger.info('Scheduled report email sent', {
            to: report.emailAddress,
            reportName: report.reportName,
          });
        } catch (emailErr) {
          logger.error('Failed to send scheduled report email', {
            to: report.emailAddress,
            error:
              emailErr instanceof Error ? emailErr.message : 'Unknown error',
          });
        }
      }

      // Update report status
      const nextRunAt = CronHelper.calculateNextRunDate(
        report.cronExpression ?? '', // Use an empty string if report.cronExpression is null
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
      const { db } = await import('../.../../database/index.js');
      const { scheduledReports } = await import(
        '../.../../database/schemas/scheduledReports.schema.js'
      );
      const { eq } = await import('drizzle-orm');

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

  /**
   * Manually trigger a report execution
   */
  static async triggerReportNow(reportId: string): Promise<void> {
    logger.info('Manually triggering report', { reportId });

    try {
      await this.executeScheduledReport(reportId);

      logger.info('Report triggered successfully', { reportId });
    } catch (error) {
      logger.error('Failed to trigger report', {
        reportId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Reload all schedules (useful after database changes)
   */
  static async reloadSchedules(): Promise<void> {
    logger.info('Reloading all schedules');

    // Stop all current jobs
    this.stopAllJobs();

    // Reinitialize
    await this.initialize();
  }

  /**
   * Calculate createdSince date based on frequency
   * Used when createdSince is not explicitly provided in filters
   */
  private static calculateCreatedSinceDate(frequency: string): string {
    const now = new Date();
    let createdSince = new Date(now);

    switch (frequency) {
      case 'daily':
        createdSince.setDate(createdSince.getDate() - 1);
        break;

      case 'weekly':
      case 'biweekly':
        createdSince.setDate(createdSince.getDate() - 7);
        break;

      case 'monthly':
        createdSince.setMonth(createdSince.getMonth() - 1);
        break;

      case 'quarterly':
        createdSince.setMonth(createdSince.getMonth() - 3);
        break;

      case 'yearly':
        createdSince.setFullYear(createdSince.getFullYear() - 1);
        break;

      default:
        // Default to 30 days ago
        createdSince.setDate(createdSince.getDate() - 30);
    }

    createdSince.setHours(0, 0, 0, 0);
    return createdSince.toISOString();
  }
}
