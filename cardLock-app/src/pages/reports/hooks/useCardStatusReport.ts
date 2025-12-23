import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/api";

// ==================== Card Status Report Types ====================

export interface CardStatusImmediateParams {
  viewFormat: "Excel" | "CSV" | "PDF";
  status?: string; // ACTIVE, INACTIVE, HOLD, DELETED, FOLLOWS, FRAUD
  includeLastUsage?: boolean;
  includeSmartFundsBalance?: boolean;
  additionalPrompts?: string; // Comma-separated values: BILL,BDAY,CNUM,etc.
}

export interface CardStatusScheduledParams {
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
  viewFormat: "Excel" | "CSV" | "PDF";
  status?: string;
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
}

export interface CardStatusRecord {
  carrierName: string;
  carrierId: string;
  cardNumber: string;
  policyNumber: string;
  status: string;
  infosSource: string;
  override: string;
  limitSource: string;
  driverId: string;
  driverName: string;
  xRef: string;
  cardCashAdvance: string;
  payrStatus: string;
  cardHours: string;
  cardMinHours: string;
  policyCashAdvance: string;
  handEnter: string;
  dayOfWeek: string;
  expireDate: string;
  billingId: string;
  odometer: string;
  unitNumber: string;
  driverLicenseNumber: string;
  // Optional fields based on additionalPrompts
  birthday?: string;
  controlNumber?: string;
  driverLicenseState?: string;
  firstInitial?: string;
  hubometer?: string;
  lastName?: string;
  poNumber?: string;
  personalId?: string;
  reeferHours?: string;
  reeferTemperature?: string;
  socialSecurity?: string;
  subFleetIdentifier?: string;
  trailerNumber?: string;
  tripNumber?: string;
  truckLicense?: string;
  truckLicenseState?: string;
  lastCardUsage?: string;
  smartFundsBalance?: string;
}

export interface CardStatusImmediateResponse {
  success: boolean;
  data: CardStatusRecord[];
  count: number;
  columns: string[];
  message?: string;
  filters?: {
    cardStatus?: string;
    includeLastUsage?: boolean;
    includeSmartFundsBalance?: boolean;
    additionalPrompts?: string;
  };
  metadata?: {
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

export type CardStatusReportParams =
  | CardStatusImmediateParams
  | CardStatusScheduledParams;

export type CardStatusReportResponse =
  | CardStatusImmediateResponse
  | ScheduledReportResponse;

// Type guard to check if params are for scheduled report
const isCardStatusScheduledParams = (
  params: CardStatusReportParams
): params is CardStatusScheduledParams => {
  return "frequency" in params;
};

// Custom hook for Card Status Report
export const useCardStatusReport = () => {
  return useMutation({
    mutationFn: async (
      params: CardStatusReportParams
    ): Promise<CardStatusReportResponse> => {
      const isScheduled = isCardStatusScheduledParams(params);
      const endpoint = isScheduled
        ? "/api/v1/reports/card-status/schedule"
        : "/api/v1/reports/card-status";

      const response = await api.get<CardStatusReportResponse>(endpoint, {
        params,
      });
      return response.data;
    },
  });
};

// ==================== Column Mappings ====================

export const CARD_STATUS_COLUMN_MAPPING: Record<string, string> = {
  "Carrier Name": "carrierName",
  "Carrier ID": "carrierId",
  "Card Number": "cardNumber",
  "Policy #": "policyNumber",
  Status: "status",
  "Infos Source": "infosSource",
  Override: "override",
  "Limit Source": "limitSource",
  "Driver ID": "driverId",
  "Driver Name": "driverName",
  "X-Ref": "xRef",
  "Card Cash Advance": "cardCashAdvance",
  "Payr-Status": "payrStatus",
  "Card Hours": "cardHours",
  "Card Min Hours": "cardMinHours",
  "Policy Cash Advance": "policyCashAdvance",
  "Hand Enter": "handEnter",
  "Day Of Week": "dayOfWeek",
  "Expire Date": "expireDate",
  "Billing ID": "billingId",
  Odometer: "odometer",
  "Unit #": "unitNumber",
  "Driver License #": "driverLicenseNumber",
};

// Additional prompt field codes mapping
export const ADDITIONAL_PROMPT_CODES: Record<string, string> = {
  BILL: "Billing ID",
  BDAY: "Birthday",
  CNUM: "Control #",
  DLIC: "Driver License #",
  DLST: "Driver License State",
  FINI: "First Initial",
  HUBO: "Hubometer",
  LNAM: "Last Name",
  ODOM: "Odometer",
  PONO: "P.O. #",
  PPIN: "Personal ID # (PIN)",
  REEH: "Reefer Hours",
  REET: "Reefer Temperature",
  SOCN: "Soc. Sec. #",
  SUBF: "Sub Fleet Identifier",
  TRLR: "Trailer #",
  TRIP: "Trip #",
  TLIC: "Truck License",
  TLST: "Truck License State",
  UNIT: "Unit #",
};

// ==================== Helper Functions ====================

/**
 * Converts API response columns to field names
 */
export const mapColumnsToFields = (columns: string[]): string[] => {
  return columns.map(
    (col) =>
      CARD_STATUS_COLUMN_MAPPING[col] || col.toLowerCase().replace(/\s+/g, "")
  );
};

/**
 * Builds additional prompts query parameter
 */
export const buildAdditionalPromptsParam = (
  selectedFields: Record<string, boolean>
): string => {
  const selected = Object.entries(selectedFields)
    .filter(([_, isSelected]) => isSelected)
    .map(([fieldCode]) => fieldCode);

  return selected.join(",");
};
export type RejectTransactionParams =
  | CardStatusImmediateParams
  | CardStatusScheduledParams;
export type RejectTransactionResponse =
  | CardStatusImmediateResponse
  | ScheduledReportResponse;

/**
 * Parses additional prompts string into array
 */
export const parseAdditionalPrompts = (prompts: string): string[] => {
  return prompts ? prompts.split(",").filter(Boolean) : [];
};
export const useRejectTransactionReport = () => {
  return useMutation({
    mutationFn: async (
      params: RejectTransactionParams
    ): Promise<RejectTransactionResponse> => {
      const isScheduled = isCardStatusScheduledParams(params);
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
