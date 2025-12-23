import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/api";

export interface FixedCardReportImmediateParams {
  createdSince: string;

  viewFormat: "Excel" | "CSV";
}

export interface FixedCardReportScheduledParams {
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
}

export interface FixedCardReportRecord {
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

export interface FixedCardReportImmediateResponse {
  success: boolean;
  data: FixedCardReportRecord[];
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

export interface FixedCardImmediateParams {
  createdSince: string;

  viewFormat: "Excel" | "CSV";
}

export interface FixedCardScheduledParams {
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  emailAddress?: string;
  description?: string;
  timezone?: string;
  viewFormat: "Excel" | "CSV";
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
}

export interface FixedCardTransaction {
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

export interface FixedCardStateTotals {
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

export interface FixedCardByState {
  state: string;
  transactions: FixedCardTransaction[];
  totals: FixedCardStateTotals;
}

export interface FixedCardImmediateResponse {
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
    byState: FixedCardByState[];
    grandTotals: FixedCardStateTotals;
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
  totals: FixedCardStateTotals;
}

export type FixedCardReportParams =
  | FixedCardReportImmediateParams
  | FixedCardReportScheduledParams;
export type FixedCardReportResponse =
  | FixedCardReportImmediateResponse
  | ScheduledReportResponse;

export type FixedCardParams =
  | FixedCardImmediateParams
  | FixedCardScheduledParams;
export type FixedCardResponse =
  | FixedCardImmediateResponse
  | ScheduledReportResponse;

const isDealerScheduledParams = (
  params: FixedCardReportParams
): params is FixedCardReportScheduledParams => {
  return "frequency" in params;
};

const isCanadianScheduledParams = (
  params: FixedCardParams
): params is FixedCardScheduledParams => {
  return "frequency" in params;
};

export const useFixedCardReportReport = () => {
  return useMutation({
    mutationFn: async (
      params: FixedCardReportParams
    ): Promise<FixedCardReportResponse> => {
      const isScheduled = isDealerScheduledParams(params);
      const endpoint = isScheduled
        ? "/api/v1/reports/dealer-transaction/schedule"
        : "/api/v1/reports/dealer-transaction";

      const response = await api.get<FixedCardReportResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};

export const useCanadianFuelTaxReport = () => {
  return useMutation({
    mutationFn: async (params: FixedCardParams): Promise<FixedCardResponse> => {
      const isScheduled = isCanadianScheduledParams(params);
      const endpoint = isScheduled
        ? "/reports/inclusive-canadian-fuel-tax/schedule"
        : "/reports/inclusive-canadian-fuel-tax";

      const response = await api.get<FixedCardResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};
