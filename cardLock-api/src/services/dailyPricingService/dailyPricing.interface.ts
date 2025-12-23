// src/services/dailyPricingService/dailyPricing.interface.ts

export interface CreateDailyPricingRequest {
  filename: string;
  fileBuffer: Buffer;
  createdBy: string;
}

export interface UpdateDailyPricingRequest {
  id: string;
  filename?: string;
  fileBuffer?: Buffer;
}

export interface DailyPricingFilterOptions {
  page?: number;
  limit?: number;
  startDate?: Date;
  endDate?: Date;
  sortOrder?: 'asc' | 'desc';
}

export interface DailyPricingResponse {
  id: string;
  filename: string;
  s3Key: string;
  s3Url: string;
  dayOfUpload: string;
  dateOfUpload: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  createdByUser?: {
    id: string;
    email: string;
    businessName: string | null;
  };
}

export interface DailyPricingListResponse {
  data: DailyPricingResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}