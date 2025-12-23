// src/api/getCardRejectTrans.ts

import { useQuery } from '@tanstack/react-query';
import { api } from './api';
export interface EnrichedRejectTransaction {
  date: string;
  invoice: string;
  locationId: number;
  locationName: string;
  city: string;
  stateProvince: string;
  errorCode: number;
  errorDescription: string;
  unit: string;
  driverId: string;
  driverName: string;
}

export interface GetCardRejectTransResponse {
  success: boolean;
  data: {
    cardNumber: string;
    rejections: EnrichedRejectTransaction[];
    totalCount: number;
  };
  message?: string;
}

interface UseGetCardRejectTransParams {
  cardNumber: string;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Hook to fetch card rejection transactions
 */
export const useGetCardRejectTrans = (
  params: UseGetCardRejectTransParams,
  enabled: boolean = true
) => {
  const { cardNumber, limit = 10, startDate, endDate } = params;

  return useQuery({
    queryKey: ['cardRejectTrans', cardNumber, limit, startDate, endDate],
    queryFn: async (): Promise<GetCardRejectTransResponse> => {
      const response = await api.get<GetCardRejectTransResponse>(
        `/card-management/edit-card/${cardNumber}/rejections`,
        {
          params: {
            limit,
            startDate,
            endDate,
          },
        }
      );
      return response.data;
    },
    enabled: enabled && !!cardNumber,
    retry: 1,
    staleTime: 30000, // 30 seconds
  });
};