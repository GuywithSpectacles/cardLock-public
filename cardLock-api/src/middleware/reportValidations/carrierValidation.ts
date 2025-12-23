import { z } from 'zod';
import { validate } from '../validation.js';

export const validateGetCarriers = validate({
    
});

export const validateCarrierSearch = validate({
  query: z.object({
    query: z
      .string()
      .min(1, 'Search query is required')
      .max(100, 'Search query is too long'),
  }),
});