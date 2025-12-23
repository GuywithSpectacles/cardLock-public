// src/api/dailyPricing.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import toast from 'react-hot-toast';

// ==================== INTERFACES ====================

export interface DailyPricing {
  id: string;
  filename: string;
  s3Key: string;
  s3Url: string;
  dayOfUpload: string;
  dateOfUpload: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  createdByUser?: {
    id: string;
    email: string;
    businessName: string | null;
  };
}

export interface DailyPricingListResponse {
  success: boolean;
  data: DailyPricing[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DailyPricingResponse {
  success: boolean;
  data: DailyPricing;
  message?: string;
}

export interface CreateDailyPricingParams {
  file: File;
}

export interface UpdateDailyPricingParams {
  id: string;
  file?: File;
  filename?: string;
}

export interface ListDailyPricingParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  sortOrder?: 'asc' | 'desc';
}

// ==================== API FUNCTIONS ====================

/**
 * Create a new daily pricing entry
 * @param params - File to upload
 * @returns Created daily pricing entry
 */
const createDailyPricing = async (
  params: CreateDailyPricingParams
): Promise<DailyPricingResponse> => {
  const formData = new FormData();
  formData.append('file', params.file);

  const response = await api.post<DailyPricingResponse>(
    '/daily-pricing',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );

  return response.data;
};

/**
 * Get daily pricing by ID
 * @param id - Daily pricing ID
 * @returns Daily pricing entry
 */
const getDailyPricingById = async (
  id: string
): Promise<DailyPricingResponse> => {
  const response = await api.get<DailyPricingResponse>(`/daily-pricing/${id}`);
  return response.data;
};

/**
 * Update daily pricing entry
 * @param params - ID and optional file or filename
 * @returns Updated daily pricing entry
 */
const updateDailyPricing = async (
  params: UpdateDailyPricingParams
): Promise<DailyPricingResponse> => {
  const formData = new FormData();

  if (params.file) {
    formData.append('file', params.file);
  }

  if (params.filename && !params.file) {
    formData.append('filename', params.filename);
  }

  const response = await api.put<DailyPricingResponse>(
    `/daily-pricing/${params.id}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );

  return response.data;
};

/**
 * Delete daily pricing entry
 * @param id - Daily pricing ID
 * @returns Success response
 */
const deleteDailyPricing = async (id: string): Promise<{ success: boolean }> => {
  const response = await api.delete<{ success: boolean; message: string }>(
    `/daily-pricing/${id}`
  );
  return response.data;
};

/**
 * List all daily pricing entries with filters
 * @param params - Pagination and filter parameters
 * @returns List of daily pricing entries
 */
const listDailyPricing = async (
  params?: ListDailyPricingParams
): Promise<DailyPricingListResponse> => {
  const response = await api.get<DailyPricingListResponse>('/daily-pricing', {
    params,
  });
  return response.data;
};

// ==================== REACT QUERY HOOKS ====================

/**
 * Hook to create daily pricing
 */
export const useCreateDailyPricing = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDailyPricing,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['daily-pricing'] });
      toast.success(data.message || 'Daily pricing created successfully');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to create daily pricing';
      toast.error(message);
    },
  });
};

/**
 * Hook to get daily pricing by ID
 */
export const useGetDailyPricingById = (id: string | null) => {
  return useQuery({
    queryKey: ['daily-pricing', id],
    queryFn: () => getDailyPricingById(id!),
    enabled: !!id,
    retry: 1,
  });
};

/**
 * Hook to update daily pricing
 */
export const useUpdateDailyPricing = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateDailyPricing,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['daily-pricing'] });
      toast.success(data.message || 'Daily pricing updated successfully');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to update daily pricing';
      toast.error(message);
    },
  });
};

/**
 * Hook to delete daily pricing
 */
export const useDeleteDailyPricing = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteDailyPricing,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-pricing'] });
      toast.success('Daily pricing deleted successfully');
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to delete daily pricing';
      toast.error(message);
    },
  });
};

/**
 * Hook to list all daily pricing with filters
 */
export const useListDailyPricing = (params?: ListDailyPricingParams) => {
  return useQuery({
    queryKey: ['daily-pricing', params],
    queryFn: () => listDailyPricing(params),
    retry: 1,
    staleTime: 30000, // 30 seconds
  });
};

// ==================== UTILITY FUNCTIONS ====================

/**
 * Download PDF file from S3 URL
 */
export const downloadDailyPricingPDF = (url: string, filename: string) => {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Open PDF in new tab
 */
export const viewDailyPricingPDF = (url: string) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};