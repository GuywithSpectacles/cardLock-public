// src/api/getCardDetails.ts
import { useQuery } from '@tanstack/react-query';
import { api } from './api';

// ==================== INTERFACES ====================

export interface CardHeader {
  companyXRef: string | null;
  handEnter: string;
  infoSource: string;
  limitSource: string;
  locationOverride: number;
  locationSource: string;
  overrideAllLocations: boolean;
  originalStatus: string | null;
  payrollStatus: string;
  override: number;
  policyNumber: number;
  status: string;
  timeSource: string;
  lastUsedDate: string | null;
  lastTransaction: number | null;
  payrollUse: string;
  payrollAtm: string;
  payrollChk: string;
  payrollAch: string;
  payrollWire: string;
  payrollDebit: string;
}

export interface CardInfo {
  infoId: string;
  lengthCheck: boolean;
  matchValue: string | null;
  maximum: number;
  minimum: number;
  reportValue: string | null;
  validationType: string;
  value: number;
}

export interface CardLimit {
  category: string;
  hours: number;
  limit: number;
  minHours: number;
  source: string;
}

export interface CardDetails {
  cardNumber: string;
  header: CardHeader;
  infos: CardInfo[];
  limits?: CardLimit[];
  locationGroups?: number[];
  timeRestrictions?: any[];
}

export interface GetCardDetailsResponse {
  success: boolean;
  data: CardDetails;
}

// ==================== API FUNCTIONS ====================

/**
 * Fetch card details by card number
 */
const fetchCardDetails = async (
  cardNumber: string
): Promise<GetCardDetailsResponse> => {
  const response = await api.get<GetCardDetailsResponse>(
    `/card-management/edit-card/${cardNumber}/details`
  );
  return response.data;
};

// ==================== REACT QUERY HOOKS ====================

/**
 * Hook to fetch card details
 */
export const useGetCardDetails = (cardNumber: string | null) => {
  return useQuery({
    queryKey: ['card-details', cardNumber],
    queryFn: () => fetchCardDetails(cardNumber!),
    enabled: !!cardNumber,
    retry: 1,
    staleTime: 0, // Always fetch fresh data
  });
};