import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/api";

export interface RejectFixedCardImmediateParams {
  startDate: string;
  endDate: string;

  policy?: string;
  cardNumber?: string;
  locationId?: string;
  invoice?: string;

  viewFormat: "Excel" | "CSV";
}

export interface RejectFixedCardScheduledParams {
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  emailAddress?: string;

  viewFormat: "Excel" | "CSV";
  timezone?: string;
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;

  policy?: string;
  cardNumber?: string;
  locationId?: string;
  invoice?: string;
}

export interface RejectFixedCardRecord {
  cardNumber: string;
  ticketNumber: string;
  unit: string;
  productCode: string;
  contractId: number;
  posDate: string;
  odometer: string;
  address: string;
  quantity: number;
  basePPU: number;
  fetRate: number;
  pftRate: number;
  netPPU: number;
  gstHstFnt: number;
  netAmount: number;
  locationNumber: string;
  transactionDate: string;
  city: string;
  province: string;
  accountNumber: string;
  customerField: string;
  mftRate: number;
  carbonTaxRate: number;
  pstAmount: number;
  currency: string;
  posTime: string;
  policy: string;
  policyDescription: string;
}

export interface RejectFixedCardImmediateResponse {
  success: boolean;
  data: RejectFixedCardRecord[];
  count: number;
  filters: {
    showFullCardNumber?: boolean;
    currency?: string;
    sortBy?: string;
  };
  metadata: {
    startDate: string;
    endDate: string;
    viewFormat: string;
  };
}

export interface ScheduledReportResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    userId: string;
    reportName: string;
    scheduleEnabled: boolean;
    frequency: string;
    cronExpression: string;
    timezone: string;
    weeklyDays: string | null;
    monthlyDay: number | null;
    quarterlyStartMonth: number | null;
    quarterlyStartDay: number | null;
    yearlyMonth: number | null;
    yearlyDay: number | null;
    emailAddress: string | null;
    filters: Record<string, unknown>;
    columns: string | null;
    sortBy: string | null;
    reportType: string;
    viewFormat: string;
    status: string;
    lastRunAt: string | null;
    nextRunAt: string | null;
    lastSuccessAt: string | null;
    lastErrorMessage: string | null;
    runCount: number;
    lastReportS3Key: string | null;
    lastReportS3Url: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

export interface RejectTransactionImmediateParams {
  startDate: string;
  endDate: string;
  policy?: string;
  cardNumber?: string;
  locationId?: string;
  invoice?: string;
  viewFormat: "Excel" | "CSV";
}

export interface RejectTransactionScheduledParams {
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  emailAddress?: string;
  policy?: string;
  cardNumber?: string;
  description?: string;
  locationId?: string;
  invoice?: string;
  timezone?: string;
  viewFormat: "Excel" | "CSV";
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
}

export interface RejectTransactionTransaction {
  unit: string;
  locationName: string;
  state: string;
  city: string;
  invoice: string;
  cardNumber: string;
  postDate: string;
  tranDate: string;
  product: string;
  ppu: number;
  volume: number;
  amount: number;
  totalExcise: number;
  provSls: number;
  provRd: number;
  gstHstFnt: number;
  pct: number;
  vtt: number;
  cap: number;
  pst: number;
  ftr: number;
}

export interface RejectTransactionStateTotals {
  volume: number;
  amount: number;
  totalExcise: number;
  provSls: number;
  provRd: number;
  gstHstFnt: number;
  pct: number;
  vtt: number;
  cap: number;
  pst: number;
  ftr: number;
}

export interface RejectTransactionByState {
  state: string;
  transactions: RejectTransactionTransaction[];
  totals: RejectTransactionStateTotals;
}

export interface RejectTransactionImmediateResponse {
  success: boolean;
  data: {
    carrierName: string;
    startDate: string;
    endDate: string;
    fuelType: string;
    carrierId: string;
    contractId: string;
    currency: string;
    state: string;
    totalRecords: number;
    byState: RejectTransactionByState[];
    grandTotals: RejectTransactionStateTotals;
  };
  count: number;
  filters: {
    country?: string;
    currency?: string;
    productType?: string;
    state?: string;
  };
  metadata: {
    carrierName: string;
    startDate: string;
    endDate: string;
    currency: string;
    state: string;
    fuelType: string;
  };
  totals: RejectTransactionStateTotals;
}

export type RejectTransactionParams =
  | RejectTransactionImmediateParams
  | RejectTransactionScheduledParams;
export type RejectTransactionResponse =
  | RejectTransactionImmediateResponse
  | ScheduledReportResponse;

export type RejectTransactionReportParams =
  | RejectTransactionImmediateParams
  | RejectTransactionScheduledParams;
export type RejectTransactionReportResponse =
  | RejectTransactionImmediateResponse
  | ScheduledReportResponse;

const isDealerScheduledParams = (
  params: RejectTransactionParams
): params is RejectTransactionScheduledParams => {
  return "frequency" in params;
};

const isRejectTransactionScheduledParams = (
  params: RejectTransactionParams
): params is RejectTransactionScheduledParams => {
  return "frequency" in params;
};

export const useRejectTransactionReport = () => {
  return useMutation({
    mutationFn: async (
      params: RejectTransactionParams
    ): Promise<RejectTransactionResponse> => {
      const isScheduled = isDealerScheduledParams(params);
      const endpoint = isScheduled
        ? "/api/v1/reports/dealer-transaction/schedule"
        : "/api/v1/reports/dealer-transaction";

      const response = await api.get<RejectTransactionResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};

export const useRejectTransactionFuelTaxReport = () => {
  return useMutation({
    mutationFn: async (
      params: RejectTransactionParams
    ): Promise<RejectTransactionResponse> => {
      const isScheduled = isRejectTransactionScheduledParams(params);
      const endpoint = isScheduled
        ? "/reports/inclusive-canadian-fuel-tax/schedule"
        : "/reports/inclusive-canadian-fuel-tax";

      const response = await api.get<RejectTransactionResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};
