// src/services/soapService/reports/getCardSummaries/cardSummaryService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCardSummariesService } from './getCardSummaries.soap.service.js';
import { GetCardSummariesResponse, CardSummary } from './getCardSummaries.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexCardSummaryService {
  /**
   * Fetch card summaries with automatic session management
   */
  static async getCardSummaries(
    type?: string,
    searchParam?: string,
    payrUse?: string
  ): Promise<GetCardSummariesResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardSummariesService.getCardSummaries(
          clientId,
          type,
          searchParam,
          payrUse
        );
      },
      'GetCardSummaries'
    );
  }

  /**
   * Get all active cards (default usage)
   */
  static async getActiveCards(): Promise<GetCardSummariesResponse> {
    return await this.getCardSummaries('STATUS', 'A');
  }

  /**
   * Get card summary by card number
   */
  static async getCardByNumber(cardNumber: string): Promise<CardSummary | null> {
    try {
      const response = await this.getActiveCards();

      if (!response.success) {
        throw new AppError('Failed to fetch card summaries', 500);
      }

      const card = response.cards.find((c) => c.cardNumber === cardNumber);
      return card || null;
    } catch (error) {
      logger.error('Failed to get card by number', {
        cardNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get card summaries as a map (cardNumber -> CardSummary)
   * Useful for quick lookups during report generation
   * IMPORTANT: Keys are trimmed to match reject transaction card numbers
   */
  static async getCardSummariesMap(): Promise<Map<string, CardSummary>> {
    try {
      const response = await this.getActiveCards();

      if (!response.success) {
        throw new AppError('Failed to fetch card summaries', 500);
      }

      const cardMap = new Map<string, CardSummary>();
      response.cards.forEach((card) => {
        // Trim card number to match reject transaction format
        const trimmedCardNumber = card.cardNumber.trim();
        cardMap.set(trimmedCardNumber, card);
      });

      logger.info(`Built card summaries map with ${cardMap.size} cards (trimmed keys)`);

      return cardMap;
    } catch (error) {
      logger.error('Failed to get card summaries map', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get cards by policy number
   */
  static async getCardsByPolicy(policyNumber: number): Promise<CardSummary[]> {
    try {
      const response = await this.getCardSummaries('POLICY', policyNumber.toString());

      if (!response.success) {
        throw new AppError('Failed to fetch card summaries', 500);
      }

      return response.cards;
    } catch (error) {
      logger.error('Failed to get cards by policy', {
        policyNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Search cards by driver name
   */
  static async searchCardsByDriverName(driverName: string): Promise<CardSummary[]> {
    try {
      const response = await this.getCardSummaries('DRIVERNAME', driverName);

      if (!response.success) {
        throw new AppError('Failed to fetch card summaries', 500);
      }

      return response.cards;
    } catch (error) {
      logger.error('Failed to search cards by driver name', {
        driverName,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}