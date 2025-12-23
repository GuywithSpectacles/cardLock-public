// src/services/soapService/reports/getPolicyDescriptions/policyService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetPolicyDescriptionsService } from './getPolicyDescriptions.soap.service.js';
import {
  GetPolicyDescriptionsResponse,
  Policy,
} from './getPolicyDescriptions.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexPolicyService {
  /**
   * Fetch all policies with automatic session management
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
   * Get policy by policy number
   */
  static async getPolicyByNumber(policyNumber: number): Promise<Policy | null> {
    try {
      const response = await this.getPolicies();

      if (!response.success) {
        throw new AppError('Failed to fetch policies', 500);
      }

      const policy = response.policies.find(
        (p) => p.policyNumber === policyNumber
      );

      return policy || null;
    } catch (error) {
      logger.error('Failed to get policy by number', {
        policyNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get policies by contract ID
   */
  static async getPoliciesByContract(contractId: number): Promise<Policy[]> {
    try {
      const response = await this.getPolicies();

      if (!response.success) {
        throw new AppError('Failed to fetch policies', 500);
      }

      return response.policies.filter((p) => p.contractId === contractId);
    } catch (error) {
      logger.error('Failed to get policies by contract', {
        contractId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Search policies by description
   */
  static async searchPolicies(searchTerm: string): Promise<Policy[]> {
    try {
      const response = await this.getPolicies();

      if (!response.success) {
        throw new AppError('Failed to fetch policies', 500);
      }

      const lowerSearch = searchTerm.toLowerCase();
      return response.policies.filter((p) =>
        p.description.toLowerCase().includes(lowerSearch)
      );
    } catch (error) {
      logger.error('Failed to search policies', {
        searchTerm,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}