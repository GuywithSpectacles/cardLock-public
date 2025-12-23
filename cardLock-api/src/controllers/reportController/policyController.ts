// src/controllers/reportController/policyController.ts

import { Response, NextFunction } from 'express';
import { WexPolicyService } from '../../services/soapService/reports/getPolicyDescriptions/policyService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';

export class PolicyController {
  /**
   * Get all policies
   * @route GET /api/v1/reports/policies
   */
  static async getPolicies(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info('Fetching all policies', {
        userId: req.user?.id,
        userRole: req.user?.role,
      });

      const response = await WexPolicyService.getPolicies();

      res.status(200).json({
        success: true,
        data: response.policies,
        count: response.totalCount,
        message: response.message,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get policy by policy number
   * @route GET /api/v1/reports/policies/:policyNumber
   */
  static async getPolicyByNumber(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { policyNumber } = req.validatedParams;

      logger.info('Fetching policy by number', {
        policyNumber,
        userId: req.user?.id,
      });

      const policy = await WexPolicyService.getPolicyByNumber(
        parseInt(policyNumber as string)
      );

      if (!policy) {
        throw new AppError('Policy not found', 404);
      }

      res.status(200).json({
        success: true,
        data: policy,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get policies by contract ID
   * @route GET /api/v1/reports/policies/contract/:contractId
   */
  static async getPoliciesByContract(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { contractId } = req.validatedParams;

      logger.info('Fetching policies by contract', {
        contractId,
        userId: req.user?.id,
      });

      const policies = await WexPolicyService.getPoliciesByContract(
        parseInt(contractId as string)
      );

      res.status(200).json({
        success: true,
        data: policies,
        count: policies.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search policies by description
   * @route GET /api/v1/reports/policies/search
   */
  static async searchPolicies(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { query } = req.validatedQuery;

      logger.info('Searching policies', {
        query,
        userId: req.user?.id,
      });

      const policies = await WexPolicyService.searchPolicies(query as string);

      res.status(200).json({
        success: true,
        data: policies,
        count: policies.length,
      });
    } catch (error) {
      next(error);
    }
  }
}