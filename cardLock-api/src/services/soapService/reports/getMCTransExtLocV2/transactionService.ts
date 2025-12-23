// src/services/soapService/reports/getMCTransExtLocV2/transactionService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetMCTransExtLocV2Service } from './getMCTransExtLocV2.soap.service.js'; 
import {
  GetMCTransExtLocV2Response,
  TransactionDateRange,
  TransactionSummary,
  Transaction
} from './getMCTransExtLocV2.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexTransactionService {
  /**
   * Fetch transactions with automatic session management
   */
  static async getTransactions(
    dateRange: TransactionDateRange
  ): Promise<GetMCTransExtLocV2Response> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetMCTransExtLocV2Service.getTransactions(
          clientId,
          dateRange
        );
      },
      'GetMCTransExtLocV2'
    );
  }

  /**
   * Get transactions with summary
   */
  static async getTransactionsWithSummary(
    dateRange: TransactionDateRange
  ): Promise<{
    transactions: Transaction[];
    summary: TransactionSummary;
    success: boolean;
  }> {
    try {
      const response = await this.getTransactions(dateRange);

      if (!response.success) {
        throw new AppError('Failed to fetch transactions', 500);
      }

      const summary = GetMCTransExtLocV2Service.generateTransactionSummary(
        response.transactions
      );

      return {
        transactions: response.transactions,
        summary,
        success: true,
      };
    } catch (error) {
      logger.error('Failed to get transactions with summary', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get transactions for today
   */
  static async getTodayTransactions(): Promise<GetMCTransExtLocV2Response> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return await this.getTransactions({
      startDate: today,
      endDate: tomorrow,
    });
  }

  /**
   * Get transactions for a specific month
   */
  static async getMonthTransactions(
    year: number,
    month: number
  ): Promise<GetMCTransExtLocV2Response> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    endDate.setHours(23, 59, 59, 999);

    return await this.getTransactions({
      startDate,
      endDate,
    });
  }

  /**
   * Get transactions for a date range with validation
   */
  static async getTransactionsByDateRange(
    startDate: string | Date,
    endDate: string | Date
  ): Promise<GetMCTransExtLocV2Response> {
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

    return await this.getTransactions({
      startDate: start,
      endDate: end,
    });
  }

  /**
   * Get transactions for specific card number
   */
  static async getTransactionsByCard(
    cardNumber: string,
    dateRange: TransactionDateRange
  ): Promise<Transaction[]> {
    const response = await this.getTransactions(dateRange);
    
    if (!response.success) {
      throw new AppError('Failed to fetch transactions', 500);
    }

    // Filter by card number
    return response.transactions.filter(
      (trans) => trans.cardNumber === cardNumber
    );
  }

  /**
   * Get transactions by location
   */
  static async getTransactionsByLocation(
    locationId: string,
    dateRange: TransactionDateRange
  ): Promise<Transaction[]> {
    const response = await this.getTransactions(dateRange);
    
    if (!response.success) {
      throw new AppError('Failed to fetch transactions', 500);
    }

    return response.transactions.filter(
      (trans) => trans.locationId === locationId
    );
  }

  /**
   * Get transactions grouped by date
   */
  static async getTransactionsGroupedByDate(
    dateRange: TransactionDateRange
  ): Promise<Map<string, Transaction[]>> {
    const response = await this.getTransactions(dateRange);
    
    if (!response.success) {
      throw new AppError('Failed to fetch transactions', 500);
    }

    const grouped = new Map<string, Transaction[]>();

    response.transactions.forEach((trans) => {
      const date = new Date(trans.transactionDate).toISOString().split('T')[0];
      
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      
      grouped.get(date)!.push(trans);
    });

    return grouped;
  }

  /**
   * Calculate total fuel consumption
   */
  static calculateTotalFuel(transactions: Transaction[]): {
    totalGallons: number;
    totalCost: number;
    averagePPU: number;
    byFuelType: Map<string, { gallons: number; cost: number }>;
  } {
    let totalGallons = 0;
    let totalCost = 0;
    const byFuelType = new Map<string, { gallons: number; cost: number }>();

    transactions.forEach((trans) => {
      trans.lineItems.forEach((item) => {
        totalGallons += item.quantity;
        totalCost += item.amount;

        const fuelType = item.category;
        if (!byFuelType.has(fuelType)) {
          byFuelType.set(fuelType, { gallons: 0, cost: 0 });
        }

        const existing = byFuelType.get(fuelType)!;
        existing.gallons += item.quantity;
        existing.cost += item.amount;
      });
    });

    const averagePPU = totalGallons > 0 ? totalCost / totalGallons : 0;

    return {
      totalGallons,
      totalCost,
      averagePPU,
      byFuelType,
    };
  }

  /**
   * Export transactions to CSV format
   */
  static exportToCSV(transactions: Transaction[]): string {
    const headers = [
      'Transaction ID',
      'Transaction Date',
      'Card Number',
      'Location Name',
      'Location City',
      'Location State',
      'Fuel Type',
      'Quantity',
      'Price Per Unit',
      'Total Amount',
      'Tax Amount',
      'Invoice',
    ].join(',');

    const rows = transactions.map((trans) => {
      return trans.lineItems.map((item) => {
        const taxAmount = item.lineTaxes.reduce((sum, tax) => sum + tax.amount, 0);
        
        return [
          trans.transactionId,
          trans.transactionDate,
          trans.cardNumber,
          trans.locationName,
          trans.locationCity,
          trans.locationState,
          item.category,
          item.quantity,
          item.ppu,
          item.amount,
          taxAmount,
          trans.invoice,
        ].join(',');
      }).join('\n');
    }).join('\n');

    return `${headers}\n${rows}`;
  }

  /**
   * Validate transaction data
   */
  static validateTransaction(transaction: Transaction): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!transaction.transactionId) {
      errors.push('Missing transaction ID');
    }

    if (!transaction.cardNumber) {
      errors.push('Missing card number');
    }

    if (!transaction.locationId) {
      errors.push('Missing location ID');
    }

    if (transaction.lineItems.length === 0) {
      errors.push('No line items found');
    }

    if (transaction.fundedTotal <= 0) {
      errors.push('Invalid transaction total');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}