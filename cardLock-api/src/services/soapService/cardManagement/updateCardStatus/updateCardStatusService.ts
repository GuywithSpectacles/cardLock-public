// src/services/soapService/cardManagement/updateCardStatus/updateCardStatusService.ts

import { GetCardV2Service } from '../../reports/getCardV2/getCardV2.soap.service.js';
import { SetCardV2Service } from '../../reports/setCardV2/setCardV2.soap.service.js';
import { SoapIntegrationService } from '../../soapService.js';
import { CardStatusHistoryService } from '../cardStatusHistory/cardStatusHistoryService.js';
import { logger } from '../../../../config/logger.js';
import { AppError, NotFoundError } from '../../../../middleware/errorHandler.js';
import type {
  UpdateCardStatusRequest,
  UpdateCardStatusResponse,
  CardStatus,
} from './updateCardStatus.interface.js';

export class UpdateCardStatusService {
  /**
   * Update card status with automatic history logging
   * Flow: getCardV2 → modify status → setCardV2 → log to DB
   */
  static async updateStatus(
    request: UpdateCardStatusRequest,
    userId: string,
    userName: string
  ): Promise<UpdateCardStatusResponse> {
    try {
      const { cardNumber, status } = request;

      logger.info('Updating card status', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        newStatus: status,
        userId,
      });

      // Get valid WEX session
      const clientId = await SoapIntegrationService.getValidSession();

      // Step 1: Get current card data
      const cardResponse = await GetCardV2Service.getCard(clientId, cardNumber);

      if (!cardResponse.success || !cardResponse.card) {
        throw new NotFoundError('Card');
      }

      const cardData = cardResponse.card;
      const previousStatus = cardData.header.status as CardStatus;

      logger.debug('Current card status', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        currentStatus: previousStatus,
        newStatus: status,
      });

      // Step 2: Check if status actually changed
      if (previousStatus === status) {
        logger.info('Status unchanged, skipping update', {
          cardNumber: cardNumber.substring(0, 10) + '...',
          status,
        });
        
        return {
          success: true,
          message: `Card status is already ${status}`,
          cardNumber,
          newStatus: status,
        };
      }

      // Step 3: Modify the status field
      cardData.header.status = status;

      // Step 4: Update card with setCardV2
      const updateResponse = await SetCardV2Service.setCard(clientId, cardData);

      if (!updateResponse.success) {
        throw new AppError('Failed to update card status', 500);
      }

      // Step 5: Log status change to database
      await CardStatusHistoryService.logStatusChange(
        cardNumber,
        previousStatus,
        status,
        userId,
        userName
      );

      logger.info('Card status updated successfully', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        previousStatus,
        newStatus: status,
      });

      return {
        success: true,
        message: `Card status updated from ${previousStatus} to ${status}`,
        cardNumber,
        newStatus: status,
      };
    } catch (error) {
      logger.error('Failed to update card status', {
        cardNumber: request.cardNumber.substring(0, 10) + '...',
        status: request.status,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to update card status', 500);
    }
  }
}