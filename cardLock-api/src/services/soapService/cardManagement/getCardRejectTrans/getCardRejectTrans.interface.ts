// src/services/soapService/cardManagement/getCardRejectTrans/getCardRejectTrans.interface.ts

export interface GetCardRejectTransRequest {
  cardNumber: string;
  limit?: number; // Number of rejections to fetch (default: 10, max: 100)
  startDate?: string; // Optional: YYYY-MM-DD format
  endDate?: string; // Optional: YYYY-MM-DD format
}

export interface EnrichedRejectTransaction {
  date: string;
  invoice: string;
  locationId: number;
  locationName: string;
  city: string;
  stateProvince: string;
  errorCode: number;
  errorDescription: string;
  unit: string;
  driverId: string;
  driverName: string;
}

export interface GetCardRejectTransResponse {
  success: boolean;
  cardNumber: string;
  rejections: EnrichedRejectTransaction[];
  totalCount: number;
  message?: string;
}