import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Global API URL used throughout the app
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// API utility function with token refresh
export async function apiRequest<T>(
  url: string, 
  options: AxiosRequestConfig,
  refreshTokenFn: () => Promise<boolean>
): Promise<AxiosResponse<T>> {
  try {
    // First attempt with current token
    return await axios(url, options);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      // Token expired, try to refresh
      const refreshSuccess = await refreshTokenFn();
      
      if (refreshSuccess) {
        // Get new token from localStorage
        const newToken = localStorage.getItem('access_token');
        
        // Update authorization header with new token
        if (newToken && options.headers) {
          options.headers['Authorization'] = `Bearer ${newToken}`;
        }
        
        // Retry request with new token
        return await axios(url, options);
      }
    }
    
    // If it's not a 401 error or token refresh failed, rethrow
    throw error;
  }
}
