import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

// Type matching your DB schema exactly
export interface ScheduledReport {
  id: string;
  userId: string;
  reportName: string;
  exportFormat?: string | null; // can be null for some reports
  scheduleReport?: string | null; // optional legacy or UI field
  scheduleEnabled: boolean; // true = scheduled, false = manual
  frequency?:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly"
    | null;
  cronExpression?: string | null;
  selectedScheduleType?: string | null;
  timezone?: string | null;

  // Optional scheduling details
  weeklyDays?: string[] | null;
  monthlyDay?: number | null;
  quarterlyStartMonth?: number | null;
  quarterlyStartDay?: number | null;
  yearlyMonth?: number | null;
  yearlyDay?: number | null;

  emailAddress?: string | null;

  // Dynamic filters (can be empty or null)
  filters?: {
    showFullCardNumber?: boolean;
    showOnlyNegative?: boolean;
    currency?: string;
    policy?: string;
    cardNumber?: string;
    cardholder?: string;
    driverId?: string;
    unit?: string;
    subFleet?: string;
    odometerMin?: number;
    odometerMax?: number;
    otherInfos?: string;
    purchaseItems?: string;
    locationId?: string;
    chain?: string;
    city?: string;
    cityExactMatch?: boolean;
    stateProvince?: string;
    country?: string;
    contract?: string;
    invoice?: string;
    invoiceExactMatch?: boolean;
    arNumber?: string;
    funding?: string;
  } | null;

  columns?: string[] | null;
  sortBy?: string | null;

  reportType?: string | null;
  viewFormat?: string | null;

  // Status
  status?: "active" | "inactive" | "paused" | "completed" | string;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  lastSuccessAt?: string | null;
  lastErrorMessage?: string | null;
  runCount?: number;

  // S3 report info
  lastReportS3Key?: string | null;
  lastReportS3Url?: string | null;

  // Metadata
  createdAt: string;
  updatedAt: string;
}

export interface GetSchedulesResponse {
  success: boolean;
  data: ScheduledReport[];
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

// Only this API exists
export const useGetSchedules = () => {
  return useQuery<GetSchedulesResponse>({
    queryKey: ["schedules"],
    queryFn: async () => {
      const response = await api.get<GetSchedulesResponse>(
        "/reports/transactions/schedules"
      );
      return response.data;
    },
  });
};
export const useDeleteSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["schedules", "delete"],
    mutationFn: async (scheduleId: string) => {
      const response = await api.delete<{
        success: boolean;
        message: string;
      }>(`/reports/transactions/schedules/${scheduleId}`);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate the schedules list to refetch fresh data
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
    onError: (error: any) => {
      // Optional: show toast error
      console.error("Failed to delete schedule:", error);
    },
  });
};

export const useGetScheduledCardStatusReports = () => {
  return useQuery({
    queryKey: ["scheduled-card-status-reports"],
    queryFn: async () => {
      const response = await api.get(`/reports/card-status/schedules`);
      return response.data;
    },
  });
};

export const useGetScheduledReports = (page: number = 1, limit: number = 10) => {
  return useQuery<GetSchedulesResponse>({
    queryKey: ["scheduled-reports", page, limit],
    queryFn: async () => {
      const response = await api.get<GetSchedulesResponse>(
        `/reports/schedules/paginated?page=${page}&limit=${limit}`
      );
      return response.data;
    },
    staleTime: 1000 * 60,
  });
};



