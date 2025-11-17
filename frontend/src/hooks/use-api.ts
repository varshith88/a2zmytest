import { useState, useCallback } from 'react';
import { useAuth } from "@/contexts/AuthContext";


export class ApiError extends Error {
  constructor(message: string, public status: number, public details?: any) {
    super(message);
    this.name = 'ApiError';
  }
}

export const useApi = () => {
  const { token, logout } = useAuth();
  const [error, setError] = useState<ApiError | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const request = useCallback(
    async <T>(url: string, options: RequestInit = {}): Promise<T | null> => {
      setIsLoading(true);
      setError(null);

      const headers = new Headers(options.headers || {});
      if (token) {
        headers.append('Authorization', `Bearer ${token}`);
      }
      if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
        headers.append('Content-Type', 'application/json');
      }

      try {
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL; // Corrected line
        const response = await fetch(`${API_BASE_URL}${url}`, {
          ...options,
          headers,
        });

        if (response.status === 401) {
          logout();
          return null;
        }

        if (!response.ok) {
          let errorData;
          try {
            errorData = await response.json();
          } catch (e) {
            errorData = { detail: response.statusText };
          }
          throw new ApiError(`API Error: ${response.status}`, response.status, errorData);
        }

        if (response.headers.get('Content-Length') === '0' || response.status === 204) {
          return null;
        }
        
        const data: T = await response.json();
        return data;
      } catch (err: any) {
        if (err instanceof ApiError) {
          setError(err);
        } else {
          setError(new ApiError(err.message, 0));
        }
        console.error('API request failed:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [token, logout]
  );

  return { request, isLoading, error };
};