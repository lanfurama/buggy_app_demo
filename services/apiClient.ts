// API Client helper for making API calls
// API and frontend run on the same port (8007), so we use relative paths
// API endpoints are prefixed with /api/v1
import logger from '../utils/logger.js';
let API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api/v1';
if (typeof process !== 'undefined' && process.env && process.env.VITE_API_URL) {
  API_BASE_URL = process.env.VITE_API_URL;
}

// Fix Mixed Content Issue: If running on HTTPS but API URL is HTTP (common in dev),
// switch to relative path if it's the same host, or upgrade protocol.
if (typeof window !== 'undefined' && window.location.protocol === 'https:' && API_BASE_URL.startsWith('http:')) {
  try {
    const url = new URL(API_BASE_URL);
    if (url.hostname === window.location.hostname) {
      // Same host (e.g. localhost), use relative path to respect HTTPS
      API_BASE_URL = '/api/v1';
    } else {
      // Different host, try upgrade to HTTPS
      API_BASE_URL = API_BASE_URL.replace('http:', 'https:');
    }
  } catch (e) {
    // Parse error, fallback to relative
    API_BASE_URL = '/api/v1';
  }
}

/**
 * Read the currently-logged-in user from localStorage and return auth headers
 * for protected API calls. Login endpoints are public and ignore these headers.
 *
 * Exported so non-JSON requests (multipart uploads, SSE) can include auth
 * without going through the JSON-only `apiClient` helpers below.
 */
export function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const saved = window.localStorage.getItem('furama_user');
    if (!saved) return {};
    const user = JSON.parse(saved);
    if (!user || user.id == null || !user.role) return {};
    return {
      'x-user-id': String(user.id),
      'x-user-role': String(user.role),
    };
  } catch {
    return {};
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  // Check if this is a room lookup endpoint (we'll suppress 404 logs for these)
  // Also suppress 404s for active-ride polling — 404 simply means "no active ride"
  const isRoomLookup = endpoint.includes('/users/room/') || endpoint.includes('/ride-requests/room/');

  // Disabled verbose logging to reduce console noise
  // if (!isRoomLookup) {
  //   console.log('API Request:', {
  //     method: options.method || 'GET',
  //     url,
  //     body: options.body ? JSON.parse(options.body as string) : undefined
  //   });
  // }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  // Only log response if not a 404 on room lookup
  const is404OnRoomLookup = response.status === 404 && isRoomLookup;
  // Disabled verbose logging
  // if (!is404OnRoomLookup) {
  //   console.log('API Response:', {
  //     status: response.status,
  //     statusText: response.statusText,
  //     ok: response.ok,
  //     url: response.url
  //   });
  // }

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch (parseError) {
      // Network or parsing error
      errorData = { 
        error: response.status >= 500 ? 'Server error' : 
               response.status >= 400 ? 'Client error' : 'Network error',
        networkError: true
      };
    }

    // Only log actual errors (not 404 on room lookup which is expected)
    if (!is404OnRoomLookup) {
      logger.error('API Error', { 
        endpoint, 
        status: response.status, 
        errorData,
        isNetworkError: !!errorData.networkError
      });
    }
    
    // Create detailed error message
    let errorMessage = errorData.message || errorData.error;
    if (!errorMessage) {
      if (response.status >= 500) {
        errorMessage = 'Server temporarily unavailable. Please try again.';
      } else if (response.status === 429) {
        errorMessage = 'Too many requests. Please wait a moment.';
      } else if (response.status === 408) {
        errorMessage = 'Request timeout. Please check your connection.';
      } else if (response.status >= 400) {
        errorMessage = 'Invalid request. Please check your input.';
      } else {
        errorMessage = `HTTP error! status: ${response.status}`;
      }
    }
    
    const error = new Error(errorMessage);
    (error as any).response = { status: response.status, body: errorData };
    (error as any).isNetworkError = !!errorData.networkError;
    (error as any).isServerError = response.status >= 500;
    (error as any).isClientError = response.status >= 400 && response.status < 500;
    throw error;
  }

  // Handle empty response (common for DELETE requests with 204 No Content)
  const contentType = response.headers.get('content-type');
  const contentLength = response.headers.get('content-length');

  // If response is empty or no content-type, return null/undefined
  if (response.status === 204 || contentLength === '0' || !contentType?.includes('application/json')) {
    // console.log('API Response: Empty body (204 No Content or no JSON)');
    return null as T;
  }

  // Try to parse JSON, but handle empty body gracefully
  const text = await response.text();
  if (!text || text.trim() === '') {
    // console.log('API Response: Empty text body');
    return null as T;
  }

  try {
    const data = JSON.parse(text);
    // console.log('API Response Data:', data);
    return data;
  } catch (parseError) {
    logger.warn('API Response: Failed to parse JSON, returning null', { parseError, endpoint });
    return null as T;
  }
}

export const apiClient = {
  get: <T>(endpoint: string) => apiRequest<T>(endpoint, { method: 'GET' }),

  post: <T>(endpoint: string, data?: any, options?: { method?: string }) => {
    const method = options?.method || 'POST';
    return apiRequest<T>(endpoint, {
      method,
      body: method !== 'DELETE' && data ? JSON.stringify(data) : undefined,
    });
  },

  put: <T>(endpoint: string, data?: any) =>
    apiRequest<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),

  patch: <T>(endpoint: string, data?: any) =>
    apiRequest<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: <T>(endpoint: string) => apiRequest<T>(endpoint, { method: 'DELETE' }),
};

