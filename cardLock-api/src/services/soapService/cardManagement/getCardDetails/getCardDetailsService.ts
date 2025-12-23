// src/services/soapService/cardManagement/getCardDetails/getCardDetailsService.ts

import { GetCardV2Service } from '../../reports/getCardV2/getCardV2.soap.service.js';
import { SoapIntegrationService } from '../../soapService.js';
import { logger } from '../../../../config/logger.js';
import { AppError, NotFoundError } from '../../../../middleware/errorHandler.js';
import type {
  GetCardDetailsRequest,
  GetCardDetailsResponse,
} from './getCardDetails.interface.js';

export class GetCardDetailsService {
  /**
   * Get card details for editing
   */
  static async getCardDetails(
    request: GetCardDetailsRequest
  ): Promise<GetCardDetailsResponse> {
    try {
      const { cardNumber } = request;

      logger.info('Fetching card details for edit', {
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      // Get valid WEX session
      const clientId = await SoapIntegrationService.getValidSession();

      // Get card data
      const cardResponse = await GetCardV2Service.getCard(clientId, cardNumber);

      if (!cardResponse.success || !cardResponse.card) {
        throw new NotFoundError('Card');
      }

      logger.info('Card details fetched successfully', {
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      return {
        success: true,
        data: cardResponse.card,
      };
    } catch (error) {
      logger.error('Failed to fetch card details', {
        cardNumber: request.cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to fetch card details', 500);
    }
  }
}