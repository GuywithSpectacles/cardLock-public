// Pagination and filtering types
export interface UserFilters {
  role?: 'admin' | 'user';
  isActive?: boolean;
  search?: string; // Search by email or business name
  stateProvince?: string;
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: 'email' | 'businessName' | 'createdAt' | 'signupDate';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Admin user list type (limited fields)
export interface AdminUserListItem {
  id: string;
  email: string;
  role: 'admin' | 'user';
  isActive: boolean;
  businessName: string | null;
  noOfCards: number | null;
  stateProvince: string | null;
  signupDate: Date | null;
  lastLoginAt: Date | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  metadata: Record<string, any> | null; // Explicitly type this
}