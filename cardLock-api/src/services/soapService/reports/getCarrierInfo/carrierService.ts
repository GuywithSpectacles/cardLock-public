// src/services/soapService/reports/getCarrierInfo/carrierService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetCarrierInfoService } from './getCarrierInfo.soap.service.js';
import {
  GetCarrierInfoResponse,
  CarrierInfo,
} from './getCarrierInfo.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexCarrierService {
  /**
   * Fetch all carriers (cardholders) with automatic session management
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
   * Get carrier IDs only (for dropdown lists)
   */
  static async getCarrierIds(): Promise<string[]> {
    try {
      const response = await this.getCarriers();

      if (!response.success) {
        throw new AppError('Failed to fetch carriers', 500);
      }

      return response.carriers.map((c) => c.carrierId);
    } catch (error) {
      logger.error('Failed to get carrier IDs', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get cardholder names only (for dropdown lists)
   */
  static async getCardholderNames(): Promise<string[]> {
    try {
      const response = await this.getCarriers();

      if (!response.success) {
        throw new AppError('Failed to fetch carriers', 500);
      }

      return response.carriers.map((c) => c.name);
    } catch (error) {
      logger.error('Failed to get cardholder names', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get carrier by carrier ID
   */
  static async getCarrierById(carrierId: string): Promise<CarrierInfo | null> {
    try {
      const response = await this.getCarriers();

      if (!response.success) {
        throw new AppError('Failed to fetch carriers', 500);
      }

      const carrier = response.carriers.find((c) => c.carrierId === carrierId);

      return carrier || null;
    } catch (error) {
      logger.error('Failed to get carrier by ID', {
        carrierId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Search carriers by name (cardholder names)
   */
  static async searchCarriers(searchTerm: string): Promise<CarrierInfo[]> {
    try {
      const response = await this.getCarriers();

      if (!response.success) {
        throw new AppError('Failed to fetch carriers', 500);
      }

      const lowerSearch = searchTerm.toLowerCase();
      return response.carriers.filter((c) =>
        c.name.toLowerCase().includes(lowerSearch)
      );
    } catch (error) {
      logger.error('Failed to search carriers', {
        searchTerm,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get carriers with location groups enabled
   */
  static async getCarriersWithLocationGroups(): Promise<CarrierInfo[]> {
    try {
      const response = await this.getCarriers();

      if (!response.success) {
        throw new AppError('Failed to fetch carriers', 500);
      }

      return response.carriers.filter((c) => c.locationGroups === true);
    } catch (error) {
      logger.error('Failed to get carriers with location groups', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}