// src/services/soapService/reports/fixedCard/fixedCardService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCardDescriptionsService } from '../getCardDescriptions/getCardDescriptions.soap.service.js';
import { GetCardRefreshingLimitsService } from '../getCardRefreshingLimits/getCardRefreshingLimits.soap.service.js';
import { GetCardV2Service } from '../getCardV2/getCardV2.soap.service.js';
import {
  GetCardDescriptionsResponse,
  CardDescription,
} from '../getCardDescriptions/getCardDescriptions.soap.interface.js';
import {
  GetCardRefreshingLimitsResponse,
  CardRefreshingLimits,
} from '../getCardRefreshingLimits/getCardRefreshingLimits.soap.interface.js';
import {
  GetCardV2Response,
  CardV2Data,
} from '../getCardV2/getCardV2.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export interface FixedCardData {
  cardDescription: CardDescription;
  refreshingLimits: CardRefreshingLimits | null;
  cardDetails: CardV2Data | null;
}

export class WexFixedCardService {
  /**
   * Fetch card descriptions with automatic session management
   */
  static async getCardDescriptions(
    createdSince: string
  ): Promise<GetCardDescriptionsResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardDescriptionsService.getCardDescriptions(
          clientId,
          createdSince
        );
      },
      'GetCardDescriptions'
    );
  }

  /**
   * Fetch refreshing limits for a card with automatic session management
   */
  static async getCardRefreshingLimits(
    cardNumber: string
  ): Promise<GetCardRefreshingLimitsResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardRefreshingLimitsService.getCardRefreshingLimits(
          clientId,
          cardNumber
        );
      },
      'GetCardRefreshingLimits'
    );
  }

  /**
   * Fetch card details (v2) with automatic session management
   */
  static async getCardV2(cardNumber: string): Promise<GetCardV2Response> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCardV2Service.getCard(clientId, cardNumber);
      },
      'GetCardV2'
    );
  }

  /**
   * Fetch all data for a single card (refreshing limits + card details)
   * Used for building the fixed card report
   */
  static async getFixedCardData(
    cardNumber: string
  ): Promise<FixedCardData | null> {
    try {
      logger.debug('Fetching complete fixed card data', {
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      // Fetch all data in parallel
      const [refreshingLimitsResponse, cardDetailsResponse] = await Promise.all([
        this.getCardRefreshingLimits(cardNumber).catch((error) => {
          logger.warn('Failed to fetch refreshing limits, continuing', {
            cardNumber: cardNumber.substring(0, 10) + '...',
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          return { success: true, limits: null } as GetCardRefreshingLimitsResponse;
        }),
        this.getCardV2(cardNumber).catch((error) => {
          logger.warn('Failed to fetch card details, continuing', {
            cardNumber: cardNumber.substring(0, 10) + '...',
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          return { success: true, card: null } as GetCardV2Response;
        }),
      ]);

      // If both failed, return null
      if (!cardDetailsResponse.card && !refreshingLimitsResponse.limits) {
        logger.warn('No data available for card', {
          cardNumber: cardNumber.substring(0, 10) + '...',
        });
        return null;
      }

      return {
        cardDescription: { cardNumber, companyXRef: null },
        refreshingLimits: refreshingLimitsResponse.limits,
        cardDetails: cardDetailsResponse.card,
      };
    } catch (error) {
      logger.error('Failed to fetch fixed card data', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      
      // Return null instead of throwing to allow report to continue with other cards
      return null;
    }
  }

  /**
   * Fetch fixed card data for multiple cards
   * Processes cards in batches to avoid overwhelming the API
   */
  static async getFixedCardDataBatch(
    cardNumbers: string[],
    batchSize: number = 10
  ): Promise<Map<string, FixedCardData>> {
    const cardDataMap = new Map<string, FixedCardData>();
    
    logger.info('Fetching fixed card data in batches', {
      totalCards: cardNumbers.length,
      batchSize,
    });

    // Process in batches
    for (let i = 0; i < cardNumbers.length; i += batchSize) {
      const batch = cardNumbers.slice(i, i + batchSize);
      
      logger.debug(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(cardNumbers.length / batchSize)}`);
      
      const batchResults = await Promise.all(
        batch.map(async (cardNumber) => {
          const data = await this.getFixedCardData(cardNumber);
          return { cardNumber, data };
        })
      );

      // Add successful results to map
      batchResults.forEach(({ cardNumber, data }) => {
        if (data) {
          cardDataMap.set(cardNumber, data);
        }
      });

      // Small delay between batches to be nice to the API
      if (i + batchSize < cardNumbers.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    logger.info('Fixed card data batch fetch complete', {
      totalCards: cardNumbers.length,
      successfulCards: cardDataMap.size,
      failedCards: cardNumbers.length - cardDataMap.size,
    });

    return cardDataMap;
  }
}