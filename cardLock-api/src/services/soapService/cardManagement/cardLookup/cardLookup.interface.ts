// ==================== INTERFACES ====================

export interface CardLookupFilters {
  searchType?: 'NUMBER' | 'UNIT' | 'DRIVERID' | 'DRIVERNAME';
  searchParam?: string;
  status?: 'A' | 'H' | 'U' | 'I' | 'ALL';
  payrUse?: 'B' | 'P' | 'N';
  page?: number;
  limit?: number;
}

export interface CardLookupResult {
  cardNumber: string;
  policyNumber: number;
  unit: string;
  driverId: string;
  driverName: string;
  xRef: string;
  status: string;
  smartFunds: string;
  // Additional useful fields
  payrollStatus: string;
  vin: string;
  gpsid: string;
}

export interface CardLookupResponse {
  success: boolean;
  data: CardLookupResult[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}