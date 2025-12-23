// src/api/cardStatusHistory.ts

import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export interface CardStatusHistoryRecord {
  id: string;
  cardNumber: string;
  previousStatus: string;
  currentStatus: string;
  updatedOn: string;
  userId: string;
  userName: string;
}

export interface GetCardStatusHistoryResponse {
  success: boolean;
  data: {
    cardNumber: string;
    history: CardStatusHistoryRecord[];
    totalCount: number;
  };
}

interface UseGetCardStatusHistoryParams {
  cardNumber: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Hook to fetch card status history
 */
export const useGetCardStatusHistory = (
  params: UseGetCardStatusHistoryParams,
  enabled: boolean = true
) => {
  const { cardNumber, startDate, endDate } = params;

  return useQuery({
    queryKey: ['cardStatusHistory', cardNumber, startDate, endDate],
    queryFn: async (): Promise<GetCardStatusHistoryResponse> => {
      const response = await api.get<GetCardStatusHistoryResponse>(
        `/card-management/edit-card/${cardNumber}/status-history`,
        {
          params: {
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