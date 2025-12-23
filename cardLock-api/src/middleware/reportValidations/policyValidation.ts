// src/middleware/reportValidations/policyValidation.ts

import { z } from 'zod';
import { validate } from '../validation.js';

export const validatePolicyNumber = validate({
  params: z.object({
    policyNumber: z
      .string()
      .regex(/^\d+$/, 'Policy number must be a valid number')
      .transform((val) => parseInt(val))
      .refine((val) => val > 0, 'Policy number must be greater than 0'),
  }),
});

export const validateContractId = validate({
  params: z.object({
    contractId: z
      .string()
      .regex(/^\d+$/, 'Contract ID must be a valid number')
      .transform((val) => parseInt(val))
      .refine((val) => val > 0, 'Contract ID must be greater than 0'),
  }),
});

export const validatePolicySearch = validate({
  query: z.object({
    query: z
      .string()
      .min(1, 'Search query is required')
      .max(100, 'Search query is too long'),
  }),
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Policy:
 *       type: object
 *       properties:
 *         contractId:
 *           type: integer
 *           example: 3731
 *         description:
 *           type: string
 *           example: "Canada Policy"
 *         policyNumber:
 *           type: integer
 *           example: 6
 */