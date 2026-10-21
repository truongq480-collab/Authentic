/**
 * @file api-response.model.ts
 * @description Chuẩn Envelope Response phản hồi từ Backend REST API Authentic Haute Parfumerie.
 */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
