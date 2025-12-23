// src/services/soapService/reports/getCardSummariesV2/cardSummaryService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCardSummariesV2Service } from './getCardSummariesV2.soap.service.js';
import { GetCardSummariesV2Response, CardSummary } from './getCardSummariesV2.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexCardSummaryService {
  /**
   * Fetch card summaries with automatic session management
   */
  static async getCardSummaries(
    payrUse: 'B' | 'P' | 'N' = 'B'
  ): Promise<GetCardSummariesV2Response> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardSummariesV2Service.getCardSummaries(clientId, payrUse);
      },
      'GetCardSummariesV2'
    );
  }

  /**
   * Get card summary by card number
   */
  static async getCardByNumber(cardNumber: string): Promise<CardSummary | null> {
    try {
      const response = await this.getCardSummaries('B');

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
   */
  static async getCardSummariesMap(): Promise<Map<string, CardSummary>> {
    try {
      const response = await this.getCardSummaries('B');

      if (!response.success) {
        throw new AppError('Failed to fetch card summaries', 500);
      }

      const cardMap = new Map<string, CardSummary>();
      response.cards.forEach((card) => {
        cardMap.set(card.cardNumber, card);
      });

      return cardMap;
    } catch (error) {
      logger.error('Failed to get card summaries map', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}