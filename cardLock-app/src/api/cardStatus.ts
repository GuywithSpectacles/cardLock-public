// src/api/cardStatus.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import toast from 'react-hot-toast';

// ==================== INTERFACES ====================

export type CardStatus = 'ACTIVE' | 'HOLD' | 'INACTIVE';

export interface UpdateCardStatusParams {
  cardNumber: string;
  status: CardStatus;
}

export interface UpdateCardStatusResponse {
  success: boolean;
  message: string;
  data: {
    cardNumber: string;
    status: CardStatus;
  };
}

// ==================== API FUNCTIONS ====================

/**
 * Update card status
 */
const updateCardStatus = async (
  params: UpdateCardStatusParams
): Promise<UpdateCardStatusResponse> => {
  const { cardNumber, status } = params;
  
  const response = await api.put<UpdateCardStatusResponse>(
    `/card-management/edit-card/${cardNumber}/status`,
    { status }
  );
  
  return response.data;
};

// ==================== REACT QUERY HOOKS ====================

/**
 * Hook to update card status
 */
export const useUpdateCardStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCardStatus,
    onSuccess: (data) => {
      // Invalidate card lookup queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['card-lookup'] });
      toast.success(data.message || 'Card status updated successfully');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to update card status';
      toast.error(message);
    },
  });
};