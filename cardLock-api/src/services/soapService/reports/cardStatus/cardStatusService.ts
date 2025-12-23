// src/services/soapService/reports/cardStatus/cardStatusService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCardSummariesService } from '../getCardSummaries/getCardSummaries.soap.service.js';
import { GetCardV2Service } from '../getCardV2/getCardV2.soap.service.js';
import { GetCarrierInfoService } from '../getCarrierInfo/getCarrierInfo.soap.service.js';
import { GetPolicyDescriptionsService } from '../getPolicyDescriptions/getPolicyDescriptions.soap.service.js';
import {
  GetCardSummariesResponse,
  CardSummary,
} from '../getCardSummaries/getCardSummaries.soap.interface.js';
import {
  GetCardV2Response,
  CardV2Data,
} from '../getCardV2/getCardV2.soap.interface.js';
import {
  GetCarrierInfoResponse,
  CarrierInfo,
} from '../getCarrierInfo/getCarrierInfo.soap.interface.js';
import {
  GetPolicyDescriptionsResponse,
  Policy,
} from '../getPolicyDescriptions/getPolicyDescriptions.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export interface CardStatusData {
  cardSummary: CardSummary;
  cardDetails: CardV2Data | null;
}

export class WexCardStatusService {
  /**
   * Fetch card summaries with automatic session management
   */
  static async getCardSummaries(
    status?: string
  ): Promise<GetCardSummariesResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        // Get all cards first, then filter if needed
        const response = await GetCardSummariesService.getCardSummaries(
          clientId,
          'B'
        );

        // Apply status filter if provided
        if (status && response.cards) {
          response.cards = response.cards.filter(
            (card) => card.status.toUpperCase() === status.toUpperCase()
          );
          response.totalCount = response.cards.length;
        }

        return response;
      },
      'GetCardSummaries'
    );
  }

  /**
   * Fetch detailed card information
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
   * Fetch carrier information
   */
  static async getCarriers(): Promise<GetCarrierInfoResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetCarrierInfoService.getCarrierInfo(clientId);
      },
      'GetCarrierInfo'
    );
  }

  /**
   * Fetch policy descriptions
   */
  static async getPolicies(): Promise<GetPolicyDescriptionsResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetPolicyDescriptionsService.getPolicies(clientId);
      },
      'GetPolicyDescriptions'
    );
  }

  /**
   * Fetch complete card status data for a single card
   */
  static async getCardStatusData(
    cardNumber: string,
    cardSummary: CardSummary
  ): Promise<CardStatusData | null> {
    try {
      logger.debug('Fetching complete card status data', {
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      // Fetch card details
      const cardDetailsResponse = await this.getCardV2(cardNumber).catch(
        (error) => {
          logger.warn('Failed to fetch card details, continuing', {
            cardNumber: cardNumber.substring(0, 10) + '...',
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          return { success: true, card: null } as GetCardV2Response;
        }
      );

      return {
        cardSummary,
        cardDetails: cardDetailsResponse.card,
      };
    } catch (error) {
      logger.error('Failed to fetch card status data', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      return null;
    }
  }

  /**
   * Fetch card status data for multiple cards in batches
   */
  static async getCardStatusDataBatch(
    cardSummaries: CardSummary[],
    batchSize: number = 10
  ): Promise<Map<string, CardStatusData>> {
    const cardDataMap = new Map<string, CardStatusData>();

    logger.info('Fetching card status data in batches', {
      totalCards: cardSummaries.length,
      batchSize,
    });

    // Process in batches
    for (let i = 0; i < cardSummaries.length; i += batchSize) {
      const batch = cardSummaries.slice(i, i + batchSize);

      logger.debug(
        `Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(cardSummaries.length / batchSize)}`
      );

      const batchResults = await Promise.all(
        batch.map(async (cardSummary) => {
          const data = await this.getCardStatusData(
            cardSummary.cardNumber,
            cardSummary
          );
          return { cardNumber: cardSummary.cardNumber, data };
        })
      );

      // Add successful results to map
      batchResults.forEach(({ cardNumber, data }) => {
        if (data) {
          cardDataMap.set(cardNumber, data);
        }
      });

      // Small delay between batches
      if (i + batchSize < cardSummaries.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    logger.info('Card status data batch fetch complete', {
      totalCards: cardSummaries.length,
      successfulCards: cardDataMap.size,
      failedCards: cardSummaries.length - cardDataMap.size,
    });

    return cardDataMap;
  }
}