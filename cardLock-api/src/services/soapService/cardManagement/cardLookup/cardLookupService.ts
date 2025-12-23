// src/services/soapService/cardManagement/cardLookupService.ts
import { GetCardSummariesService } from '../../reports/getCardSummaries/getCardSummaries.soap.service.js';
import { SoapIntegrationService } from '../../soapService.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';
import type { CardSummary } from '../../reports/getCardSummaries/getCardSummaries.soap.interface.js';
import { CardLookupFilters, CardLookupResponse, CardLookupResult } from './cardLookup.interface.js';



// ==================== SERVICE ====================

export class CardLookupService {
  /**
   * Search/lookup cards with filters and pagination
   */
  static async lookupCards(
    filters: CardLookupFilters
  ): Promise<CardLookupResponse> {
    try {
      const { searchType, searchParam, status, payrUse, page = 1, limit = 10 } = filters;

      logger.info('Card lookup request', {
        filters,
      });

      // Get valid WEX session
      const clientId = await SoapIntegrationService.getValidSession();

      // Determine WEX search parameters
      let wexSearchType: string | undefined;
      let wexSearchParam: string | undefined;

      // Handle status filter (special case)
      if (status && status !== 'ALL') {
        wexSearchType = 'STATUS';
        wexSearchParam = status;
      }
      // Handle other search types
      else if (searchType && searchParam) {
        wexSearchType = searchType;
        wexSearchParam = searchParam;
      }

      logger.debug('WEX API call parameters', {
        clientId: clientId.substring(0, 10) + '...',
        type: wexSearchType,
        searchParam: wexSearchParam,
        payrUse,
      });

      // Call WEX API
      const response = await GetCardSummariesService.getCardSummaries(
        clientId,
        wexSearchType,
        wexSearchParam,
        payrUse
      );

      if (!response.success || !response.cards) {
        logger.warn('No cards found', { filters });
        return {
          success: true,
          data: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
          message: 'No cards found matching the criteria',
        };
      }

      // Transform cards to lookup results
      const transformedCards = response.cards.map(card => this.transformCardSummary(card));

      // Apply client-side pagination
      const total = transformedCards.length;
      const totalPages = Math.ceil(total / limit);
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedCards = transformedCards.slice(startIndex, endIndex);

      logger.info('Card lookup successful', {
        total,
        returned: paginatedCards.length,
        page,
        limit,
      });

      return {
        success: true,
        data: paginatedCards,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    } catch (error) {
      logger.error('Card lookup failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filters,
      });

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to lookup cards', 500);
    }
  }

  /**
   * Transform CardSummary to CardLookupResult
   */
  private static transformCardSummary(card: CardSummary): CardLookupResult {
    return {
      cardNumber: card.cardNumber || '',
      policyNumber: card.policyNumber || 0,
      unit: card.unitNumber || '',
      driverId: card.driverId || '',
      driverName: card.driverName || '',
      xRef: card.companyXref || '',
      status: card.status || '',
      smartFunds: this.determineSmartFunds(card),
      payrollStatus: card.payrollStatus || '',
      vin: card.vin || '',
      gpsid: card.gpsid || '',
    };
  }

  /**
   * Determine SmartFunds status from card data
   * SmartFunds cards have payrollUse set and payrollStatus active
   */
  private static determineSmartFunds(card: CardSummary): string {
    // Check if card has payroll capabilities
    if (card.payrollUse) {
      // P = Payroll Only, B = Both
      if (card.payrollUse === 'P' || card.payrollUse === 'B') {
        // Check if payroll is active
        if (card.payrollStatus === 'Active') {
          return 'Active';
        } else if (card.payrollStatus === 'Inactive') {
          return 'Inactive';
        } else if (card.payrollStatus === 'Follows') {
          return 'Follows Card';
        }
        return card.payrollStatus || 'Unknown';
      }
    }
    return 'Not Enabled';
  }

  /**
   * Get card by card number (convenience method)
   */
  static async getCardByNumber(cardNumber: string): Promise<CardLookupResult | null> {
    try {
      const response = await this.lookupCards({
        searchType: 'NUMBER',
        searchParam: cardNumber,
        page: 1,
        limit: 1,
      });

      if (response.data.length > 0) {
        return response.data[0];
      }

      return null;
    } catch (error) {
      logger.error('Failed to get card by number', {
        cardNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get cards by driver ID (convenience method)
   */
  static async getCardsByDriverId(driverId: string): Promise<CardLookupResult[]> {
    try {
      const response = await this.lookupCards({
        searchType: 'DRIVERID',
        searchParam: driverId,
        page: 1,
        limit: 100, // Get all cards for this driver
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to get cards by driver ID', {
        driverId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get cards by unit (convenience method)
   */
  static async getCardsByUnit(unit: string): Promise<CardLookupResult[]> {
    try {
      const response = await this.lookupCards({
        searchType: 'UNIT',
        searchParam: unit,
        page: 1,
        limit: 100, // Get all cards for this unit
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to get cards by unit', {
        unit,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}