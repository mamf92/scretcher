import { cache } from 'react';
const BASE_URL = 'https://v2.api.noroff.dev';

export interface ApiError {
  errors?: {
    code?: string;
    message: string;
    path?: string[];
  }[];
  status?: string;
  statusCode?: number;
}

export class ApiClientError extends Error {
  public apiError: ApiError;
  public statusCode: number;

  constructor(apiError: ApiError, statusCode: number) {
    super(apiError.errors?.[0]?.message || 'API Client Error occurred');
    this.name = 'ApiClientError';
    this.apiError = apiError;
    this.statusCode = statusCode;
  }
}

async function apiClient<T = unknown>(endpoint: string): Promise<T> {
  const config: RequestInit = {
    method: 'GET',
    signal: AbortSignal.timeout(12000),
    next: { revalidate: 3600 },
  };

  const response = await fetch(BASE_URL + endpoint, config);
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiClientError(
      {
        statusCode: response.status,
        errors: Array.isArray(payload?.errors)
          ? payload.errors
          : [{ message: response.statusText }],
      },
      response.status,
    );
  }
  return response.json();
}

// Deduplicate metadata and page requests within the same server render.
export const get = cache(apiClient);
