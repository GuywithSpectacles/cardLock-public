// src/services/soapService/reports/getChildTranRejects/rejectTransactionService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetChildTranRejectsService } from './getChildTranRejects.soap.service.js';
import { GetChildTranRejectsResponse } from './getChildTranRejects.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexRejectTransactionService {
  /**
   * Fetch reject transactions with automatic session management
   */
  static async getRejectTransactions(
    startDate: string,
    endDate: string
  ): Promise<GetChildTranRejectsResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetChildTranRejectsService.getChildTranRejects(
          clientId,
          startDate,
          endDate
        );
      },
      'GetChildTranRejects'
    );
  }

  /**
   * Get reject transactions by date range with validation
   */
  static async getRejectTransactionsByDateRange(
    startDate: string | Date,
    endDate: string | Date
  ): Promise<GetChildTranRejectsResponse> {
    const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

    // Validate dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new AppError('Invalid date format', 400);
    }

    if (start > end) {
      throw new AppError('Start date must be before end date', 400);
    }

    // Check if date range is too large (max 90 days)
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 90) {
      throw new AppError('Date range cannot exceed 90 days', 400);
    }

    // Format dates to ISO 8601 with timezone
    const startDateISO = start.toISOString();
    const endDateISO = end.toISOString();

    return await this.getRejectTransactions(startDateISO, endDateISO);
  }
}