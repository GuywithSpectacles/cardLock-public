import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthResponse } from "../types";
import { api } from "./api";
import type {
  Client,
  CreateClientData,
  UpdateClientData,
} from "../types/users";
import type { VolumeReportImmediateResponse } from "../pages/reports/utils/provinceStatusReportExcel";

export interface RunReportParams {
  startDate: string;
  endDate: string;
  columns?: string;
  showFullCardNumber?: boolean;
  showOnlyNegative?: boolean;
  currency?: string;
  policy?: string;
  cardNumber?: string;
  cardholder?: string;
  driverId?: string;
  unit?: string;
  subFleet?: string;
  saveReport?: boolean;
  sortBy?: string;
  odometerMin?: string;
  odometerMax?: string;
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
}
export const useGetUsers = (role?: "admin" | "user") => {
  return useQuery({
    queryKey: ["users", role],
    queryFn: async () => {
      const response = await api.get<{
        success: boolean;
        data: { users: Client[]; count: number };
      }>("/users", { params: role ? { role } : undefined });
      return response.data;
    },
  });
};

export const useGetUserById = (id: string) => {
  return useQuery({
    queryKey: ["user", id],
    queryFn: async () => {
      const response = await api.get<AuthResponse>(`/users/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userData: CreateClientData) => {
      const response = await api.post<AuthResponse>("/auth/register", userData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      updateData,
    }: {
      id: string;
      updateData: UpdateClientData;
    }) => {
      const response = await api.put<AuthResponse>(`/users/${id}`, updateData);
      return response.data;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["user", id] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
};

export const useRunTransactionReport = () => {
  return useMutation({
    mutationFn: async (params: RunReportParams) => {
      const response = await api.get("/reports/transactions/excel-format", {
        params,
        responseType: "blob", // Important for file download
      });
      return response.data;
    },
  });
};

// Request params interface
export interface FuelTaxReportParams {
  startDate?: string;
  endDate?: string;
  contract: string;
  viewFormat: string;
  reportName: string;
  reportType: string;
  productType: string;
  currency: string;
  state?: string;
  // Schedule-specific fields
  frequency?: string;
  dailyTime?: string;
  weeklyDay?: string;
  biweeklyDay?: string;
  monthly?: string;
  quarterlyMonth?: string;
  quarterlyDay?: string;
  yearlyMonth?: string;
  yearlyDay?: string;
  emailAddress?: string;
  [key: string]: string | undefined; // ✅ allow dynamic keys
}
export type TransactionRow = [
  string, // Unit
  string, // Location Name
  string, // City
  string, // State
  string, // Invoice
  string, // Post Date
  string, // Tran Date
  string, // PPU
  string, // Volume
  string, // Amount
  string, // State Tax
  string, // Federal Tax
];

// Immediate Report Response Types
export interface Transaction {
  unit: string;
  locationName: string;
  city: string;
  state: string;
  invoice: string;
  postDate: string;
  tranDate: string;
  ppu: number;
  volume: number;
  amount: number;
  stateTax: number;
  federalTax: number;
}

interface StateTotals {
  volume: number;
  amount: number;
  stateTax: number;
  federalTax: number;
}

export interface ByState {
  state: string;
  transactions: Transaction[];
  totals: StateTotals;
}

interface GrandTotals {
  volume: number;
  amount: number;
  stateTax: number;
  federalTax: number;
}

export interface ImmediateReportData {
  carrierName: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  carrierId: string;
  contractId: string;
  currency: string;
  state: string;
  totalRecords: number;
  byState: ByState[];
  grandTotals: GrandTotals;
}

interface ImmediateReportFilters {
  currency: string;
  productType: string;
  contract: string;
  state: string;
}

interface ImmediateReportMetadata {
  carrierName: string;
  startDate: string;
  endDate: string;
  currency: string;
  state: string;
  fuelType: string;
}

export interface ImmediateReportResponse {
  success: boolean;
  data: ImmediateReportData;
  count: number;
  filters: ImmediateReportFilters;
  metadata: ImmediateReportMetadata;
  totals: GrandTotals;
}

// Scheduled Report Response Types
interface ScheduledReportFilters {
  state: string;
  contract: string;
  currency: string;
  productType: string;
}

export interface ScheduledReportData {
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
  filters: ScheduledReportFilters;
  columns: string[] | null;
  sortBy: string | null;
  reportType: string;
  viewFormat: string;
  status: string;
  lastRunAt: string;
  nextRunAt: string;
  lastSuccessAt: string;
  lastErrorMessage: string | null;
  runCount: number;
  lastReportS3Key: string;
  lastReportS3Url: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduledReportResponse {
  success: boolean;
  data: ScheduledReportData[];
  count: number;
}

// Union type for both responses
export type FuelTaxReportResponse =
  | ImmediateReportResponse
  | ScheduledReportResponse;

export const useFuelTaxReport = () => {
  return useMutation({
    mutationFn: async (
      params: FuelTaxReportParams
    ): Promise<FuelTaxReportResponse> => {
      const response = await api.get<FuelTaxReportResponse>(
        "/reports/fuel-tax",
        {
          params,
        }
      );
      return response.data;
    },
  });
};

// Type guard to check if response is immediate report
export const isImmediateReport = (
  response: FuelTaxReportResponse
): response is ImmediateReportResponse => {
  return "metadata" in response && "totals" in response;
};
type ImmediateResponse =
  | VolumeReportImmediateResponse
  | ProvinceStatusReportResponse;

export function isProvinceImmediateReport(
  response: ImmediateResponse
): response is VolumeReportImmediateResponse {
  return (
    response?.data &&
    "byStateProvince" in response.data &&
    "totals" in response.data
  );
}

// Type guard to check if response is scheduled report
export const isScheduledReport = (
  response: FuelTaxReportResponse
): response is ScheduledReportResponse => {
  return Array.isArray(response.data);
};
type oneTimeParams = {
  reportName?: string;
  frequency?: string;
  timezone?: string;

  columns?: string;
  emailAddress?: string;
  showFullCardNumber?: boolean;
  showOnlyNegative?: boolean;
  currency?: string;
  cityExactMatch?: boolean;
  invoiceExactMatch?: boolean;

  cardNumber?: string;
  cardholder?: string;
  driverId?: string;
  unit?: string;
  subFleet?: string;
  odometerMin?: string | number;
  odometerMax?: string | number;
  otherInfos?: string;
  purchaseItems?: string;
  city?: string;
  stateProvince?: string;
  country?: string;
  invoice?: string;
  funding?: string;
  chain?: string;
  locationId?: string;
  contract?: string;
  arNumber?: string;

  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
};

export const useRunScheduledReport = () => {
  return useMutation({
    mutationFn: async (params: oneTimeParams) => {
      const response = await api.get("/reports/transactions/excel-format", {
        params,
      });
      return response.data;
    },
  });
};
export const usePolicies = () =>
  useQuery({
    queryKey: ["policies"],
    queryFn: async () => {
      const res = await api.get("/reports/policies");
      return res.data.data; // array of policies
    },
  });

// Fetch card numbers
export const useCardsWithoutDriverID = () =>
  useQuery({
    queryKey: ["cardsWithoutDriverID"],
    queryFn: async () => {
      const res = await api.get("/reports/cards-without-driverID");
      return res.data.data; // array of card numbers
    },
  });
export const useCardHolderNamesFetching = () =>
  useQuery({
    queryKey: ["cardsHoldersNames"],
    queryFn: async () => {
      const res = await api.get("/reports/carriers");
      return res.data.data; // array of card numbers
    },
  });
export interface EditScheduledReportParams {
  scheduleId: string;
  reportName: string;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly"
    | null;
  timezone: string;
  startDate?: string;
  endDate?: string;
  columns: string[];
  emailAddress?: string;
  weeklyDays?: string[];
  scheduleEnabled?: boolean;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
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
  };
}

export const useEditScheduledReport = () => {
  return useMutation({
    mutationFn: async ({
      scheduleId,
      ...params
    }: EditScheduledReportParams) => {
      const response = await api.patch(
        `/reports/schedules/${scheduleId}`,
        params
      );
      return response.data;
    },
  });
};
export interface provinceStatusReportParams {
  startDate?: string;
  endDate?: string;
  contract: string;
  viewFormat: string;
  reportName: string;
  reportType: string;
  productType: string;
  currency: string;
  // Schedule-specific fields
  frequency?: string;
  dailyTime?: string;
  weeklyDay?: string;
  biweeklyDay?: string;
  monthly?: string;
  quarterlyMonth?: string;
  quarterlyDay?: string;
  yearlyMonth?: string;
  yearlyDay?: string;
  emailAddress?: string;
  [key: string]: string | undefined; // ✅ allow dynamic keys
}
export type ProvinceStatusReportResponse =
  | ImmediateReportResponse
  | ScheduledReportResponse;

export const useProvinceStatusReport = () => {
  return useMutation({
    mutationFn: async (
      params: provinceStatusReportParams
    ): Promise<ProvinceStatusReportResponse> => {
      const response = await api.get<ProvinceStatusReportResponse>(
        "/reports/volume-by-state-province",
        {
          params,
        }
      );
      return response.data;
    },
  });
};
