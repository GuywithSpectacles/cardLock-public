// src/services/soapService/reports/getCardsWithNoDriverId/cardNoDriverService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCardsWithNoDriverIdService } from './getCardsWithNoDriverId.soap.service.js';
import { GetCardsWithNoDriverIdResponse } from './getCardsWithNoDriverId.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexCardNoDriverService {
  /**
   * Fetch all cards with no driver ID with automatic session management
   */
  static async getCardsWithNoDriverId(
    cardType?: string
  ): Promise<GetCardsWithNoDriverIdResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardsWithNoDriverIdService.getCardsWithNoDriverId(
          clientId,
          cardType
        );
      },
      'GetCardsWithNoDriverId'
    );
  }

  /**
   * Check if a specific card number exists in cards with no driver ID
   */
  static async isCardWithoutDriver(cardNumber: string): Promise<boolean> {
    try {
      const response = await this.getCardsWithNoDriverId();

      if (!response.success) {
        throw new AppError('Failed to fetch cards', 500);
      }

      return response.cardNumbers.includes(cardNumber);
    } catch (error) {
      logger.error('Failed to check if card is without driver', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get count of cards without driver ID
   */
  static async getCountWithoutDriver(cardType?: string): Promise<number> {
    try {
      const response = await this.getCardsWithNoDriverId(cardType);

      if (!response.success) {
        throw new AppError('Failed to fetch cards', 500);
      }

      return response.totalCount;
    } catch (error) {
      logger.error('Failed to get count of cards without driver', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get paginated cards without driver ID
   */
  static async getCardsPaginated(
    page: number = 1,
    limit: number = 50,
    cardType?: string
  ): Promise<{
    cardNumbers: string[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> {
    try {
      const response = await this.getCardsWithNoDriverId(cardType);

      if (!response.success) {
        throw new AppError('Failed to fetch cards', 500);
      }

      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedCards = response.cardNumbers.slice(startIndex, endIndex);
      const totalPages = Math.ceil(response.totalCount / limit);

      return {
        cardNumbers: paginatedCards,
        page,
        limit,
        totalCount: response.totalCount,
        totalPages,
      };
    } catch (error) {
      logger.error('Failed to get paginated cards', {
        page,
        limit,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}