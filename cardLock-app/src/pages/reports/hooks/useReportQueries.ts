import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/api";

export interface DealerTransactionImmediateParams {
  startDate: string;
  endDate: string;
  showFullCardNumber?: boolean;
  currency?: string;
  contract?: string;
  policy?: string;
  cardNumber?: string;
  locationId?: string;
  unit?: string;
  country?: string;
  state?: string;
  city?: string;
  sortBy?: string;
  viewFormat: "Excel" | "CSV";
}

export interface DealerTransactionScheduledParams {
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  emailAddress?: string;
  currency?: string;
  contract?: string;
  viewFormat: "Excel" | "CSV";
  timezone?: string;
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
  showFullCardNumber?: boolean;
  sortBy?: string;
  policy?: string;
  cardNumber?: string;
  locationId?: string;
  unit?: string;
  country?: string;
  state?: string;
  city?: string;
}

export interface DealerTransactionRecord {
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

export interface DealerTransactionImmediateResponse {
  success: boolean;
  data: DealerTransactionRecord[];
  count: number;
  policy?: string;
  cardNumber?: string;
  locationId?: string;
  invoice?: string;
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

export interface CanadianReportImmediateParams {
  startDate: string;
  endDate: string;
  productType?: string;
  contract?: string;
  state?: string;
  viewFormat: "Excel" | "CSV";
  currency?: string;
  country?: string;
}

export interface CanadianReportScheduledParams {
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  emailAddress?: string;
  productType?: string;
  viewFormat: "Excel" | "CSV";
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
  contract?: string;
  state?: string;
  currency?: string;
  country?: string;
}

export interface CanadianTransaction {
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

export interface CanadianStateTotals {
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

export interface CanadianByState {
  state: string;
  transactions: CanadianTransaction[];
  totals: CanadianStateTotals;
}

export interface CanadianReportImmediateResponse {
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
    byState: CanadianByState[];
    grandTotals: CanadianStateTotals;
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
  totals: CanadianStateTotals;
}

export type DealerTransactionParams =
  | DealerTransactionImmediateParams
  | DealerTransactionScheduledParams;
export type DealerTransactionResponse =
  | DealerTransactionImmediateResponse
  | ScheduledReportResponse;

export type CanadianReportParams =
  | CanadianReportImmediateParams
  | CanadianReportScheduledParams;
export type CanadianReportResponse =
  | CanadianReportImmediateResponse
  | ScheduledReportResponse;

const isDealerScheduledParams = (
  params: DealerTransactionParams
): params is DealerTransactionScheduledParams => {
  return "frequency" in params;
};

const isCanadianScheduledParams = (
  params: CanadianReportParams
): params is CanadianReportScheduledParams => {
  return "frequency" in params;
};

export const useDealerTransactionReport = () => {
  return useMutation({
    mutationFn: async (
      params: DealerTransactionParams
    ): Promise<DealerTransactionResponse> => {
      const isScheduled = isDealerScheduledParams(params);
      const endpoint = isScheduled
        ? "/api/v1/reports/dealer-transaction/schedule"
        : "/api/v1/reports/dealer-transaction";

      const response = await api.get<DealerTransactionResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};

export const useCanadianFuelTaxReport = () => {
  return useMutation({
    mutationFn: async (
      params: CanadianReportParams
    ): Promise<CanadianReportResponse> => {
      const isScheduled = isCanadianScheduledParams(params);
      const endpoint = isScheduled
        ? "/reports/inclusive-canadian-fuel-tax/schedule"
        : "/reports/inclusive-canadian-fuel-tax";

      const response = await api.get<CanadianReportResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};
