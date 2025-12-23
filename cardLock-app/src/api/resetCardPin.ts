// src/api/resetCardPin.ts
import { useMutation } from '@tanstack/react-query';
import { api } from './api';
import toast from 'react-hot-toast';

// ==================== INTERFACES ====================

export interface ResetCardPinParams {
  cardNumber: string;
  email: string;
}

export interface ResetCardPinResponse {
  success: boolean;
  message: string;
}

// ==================== API FUNCTIONS ====================

/**
 * Reset card PIN
 */
const resetCardPin = async (
  params: ResetCardPinParams
): Promise<ResetCardPinResponse> => {
  const { cardNumber, email } = params;
  
  const response = await api.post<ResetCardPinResponse>(
    `/card-management/edit-card/${cardNumber}/reset-pin`,
    { email }
  );
  
  return response.data;
};

// ==================== REACT QUERY HOOKS ====================

/**
 * Hook to reset card PIN
 */
export const useResetCardPin = () => {
  return useMutation({
    mutationFn: resetCardPin,
    onSuccess: (data) => {
      toast.success(data.message || 'PIN reset successfully. Check your email.');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to reset PIN';
      toast.error(message);
    },
  });
};