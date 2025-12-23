// src/api/cardLookup.ts
import { useQuery } from '@tanstack/react-query';
import { api } from './api';

// ==================== INTERFACES ====================

export interface CardLookupResult {
  cardNumber: string;
  policyNumber: number;
  unit: string;
  driverId: string;
  driverName: string;
  xRef: string;
  status: string;
  smartFunds: string;
  payrollStatus: string;
  vin: string;
  gpsid: string;
}

export interface CardLookupParams {
  page?: number;
  limit?: number;
  searchType?: 'NUMBER' | 'UNIT' | 'DRIVERID' | 'DRIVERNAME';
  searchParam?: string;
  status?: 'A' | 'H' | 'U' | 'I' | 'ALL';
  payrUse?: 'B' | 'P' | 'N';
}

export interface CardLookupResponse {
  success: boolean;
  data: CardLookupResult[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

// ==================== API FUNCTIONS ====================

/**
 * Fetch cards with filters and pagination
 */
const fetchCards = async (
  params?: CardLookupParams
): Promise<CardLookupResponse> => {
  const response = await api.get<CardLookupResponse>(
    '/card-management/cards',
    { params }
  );
  return response.data;
};

// ==================== REACT QUERY HOOKS ====================

/**
 * Hook to fetch cards with filters
 */
export const useCardLookup = (params?: CardLookupParams) => {
  return useQuery({
    queryKey: ['card-lookup', params],
    queryFn: () => fetchCards(params),
    retry: 1,
    staleTime: 30000, // 30 seconds
  });
};