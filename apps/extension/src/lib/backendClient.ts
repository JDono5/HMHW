/**
 * Backend Client - Handles all communication with FastAPI backend
 * Includes retry logic, timeout handling, and chrome.storage persistence
 */

import type { ChatRequest, ChatResponse, VisionRequest, VisionResponse } from '@hmhw/shared';

const DEFAULT_BACKEND_URL = 'http://127.0.0.1:8001';
const REQUEST_TIMEOUT_MS = 8000;
const STORAGE_KEY_BACKEND_URL = 'hmhw_backend_url';

export interface BackendError {
  type: 'network' | 'timeout' | 'http' | 'parse';
  message: string;
  statusCode?: number;
}

/**
 * Get the configured backend URL from chrome.storage
 */
export async function getBackendUrl(): Promise<string> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY_BACKEND_URL);
    return result[STORAGE_KEY_BACKEND_URL] || DEFAULT_BACKEND_URL;
  } catch (error) {
    console.warn('Failed to get backend URL from storage, using default:', error);
    return DEFAULT_BACKEND_URL;
  }
}

/**
 * Save backend URL to chrome.storage
 */
export async function setBackendUrl(url: string): Promise<void> {
  try {
    await chrome.storage.local.set({ [STORAGE_KEY_BACKEND_URL]: url });
  } catch (error) {
    console.error('Failed to save backend URL to storage:', error);
    throw error;
  }
}

/**
 * Fetch wrapper with timeout and error handling
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw {
        type: 'timeout',
        message: `Request timed out after ${timeoutMs}ms`,
      } as BackendError;
    }
    throw {
      type: 'network',
      message: error instanceof Error ? error.message : 'Network error',
    } as BackendError;
  }
}

/**
 * Parse JSON response with error handling
 */
async function parseJsonResponse<T>(response: Response): Promise<T> {
  try {
    return await response.json();
  } catch (error) {
    throw {
      type: 'parse',
      message: 'Failed to parse response as JSON',
    } as BackendError;
  }
}

/**
 * Health check - calls GET /health
 */
export async function healthCheck(): Promise<{ ok: boolean }> {
  const backendUrl = await getBackendUrl();
  
  try {
    const response = await fetchWithTimeout(`${backendUrl}/health`);
    
    if (!response.ok) {
      throw {
        type: 'http',
        message: `Health check failed with status ${response.status}`,
        statusCode: response.status,
      } as BackendError;
    }
    
    return await parseJsonResponse<{ ok: boolean }>(response);
  } catch (error) {
    if ((error as BackendError).type) {
      throw error;
    }
    throw {
      type: 'network',
      message: error instanceof Error ? error.message : 'Unknown error',
    } as BackendError;
  }
}

/**
 * Send chat message - calls POST /chat
 */
export async function sendChat(request: ChatRequest): Promise<ChatResponse> {
  const backendUrl = await getBackendUrl();
  
  try {
    const response = await fetchWithTimeout(`${backendUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw {
        type: 'http',
        message: `Chat request failed: ${response.status} - ${errorText}`,
        statusCode: response.status,
      } as BackendError;
    }
    
    return await parseJsonResponse<ChatResponse>(response);
  } catch (error) {
    if ((error as BackendError).type) {
      throw error;
    }
    throw {
      type: 'network',
      message: error instanceof Error ? error.message : 'Unknown error',
    } as BackendError;
  }
}

/**
 * Send vision request - calls POST /vision
 */
export async function sendVision(request: VisionRequest): Promise<VisionResponse> {
  const backendUrl = await getBackendUrl();
  
  try {
    const response = await fetchWithTimeout(`${backendUrl}/vision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw {
        type: 'http',
        message: `Vision request failed: ${response.status} - ${errorText}`,
        statusCode: response.status,
      } as BackendError;
    }
    
    return await parseJsonResponse<VisionResponse>(response);
  } catch (error) {
    if ((error as BackendError).type) {
      throw error;
    }
    throw {
      type: 'network',
      message: error instanceof Error ? error.message : 'Unknown error',
    } as BackendError;
  }
}

/**
 * Format error for display in UI
 */
export function formatBackendError(error: BackendError): string {
  switch (error.type) {
    case 'timeout':
      return 'Request timed out. Check if backend is running.';
    case 'network':
      return `Network error: ${error.message}. Is the backend running at the configured URL?`;
    case 'http':
      return `Server error (${error.statusCode || 'unknown'}): ${error.message}`;
    case 'parse':
      return 'Failed to parse server response. Backend may have returned invalid data.';
    default:
      return `Unknown error: ${error.message}`;
  }
}

