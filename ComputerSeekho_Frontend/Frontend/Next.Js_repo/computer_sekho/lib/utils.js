import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"
import { API_CONFIG, getApiUrl } from "./config";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Fetches all placement data from the backend
 * @returns {Promise<Array>} - Array of placement data for all batches
 */
export async function fetchPlacementData() {
  try {
    const response = await fetch('/api/placements');
    
    if (!response.ok) {
      throw new Error(`Failed to fetch placement data: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching placement data:', error);
    throw error;
  }
}

/**
 * Updates a student's placement status
 * @param {number} studentId - The student's ID
 * @param {boolean} isPlaced - Whether the student is placed or not
 * @param {string} token - Authorization token
 * @returns {Promise<Object>} - The updated student data
 */
export async function updateStudentPlacementStatus(studentId, isPlaced, token) {
  const response = await fetch(
    `/api/students/${studentId}/isplaced?isPlaced=${encodeURIComponent(isPlaced)}`,
    {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to update placement status: ${errorText}`);
  }

  return response.json();
}

/**
 * Token management utilities
 */
export const tokenUtils = {
  // Save token to sessionStorage
  saveToken: (token) => {
    try {
      sessionStorage.setItem('token', token);
      return true;
    } catch (error) {
      console.error('Failed to save token:', error);
      return false;
    }
  },

  // Get token from sessionStorage
  getToken: () => {
    try {
      const token = sessionStorage.getItem('token');
      return token;
    } catch (error) {
      console.error('Failed to get token:', error);
      return null;
    }
  },

  // Remove token from sessionStorage
  removeToken: () => {
    try {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('admin');
      sessionStorage.removeItem('img_path');
      return true;
    } catch (error) {
      console.error('Failed to remove token:', error);
      return false;
    }
  },

  // Check if token exists
  hasToken: () => {
    const token = sessionStorage.getItem('token');
    return !!token;
  },

  // Validate token format (basic check)
  isValidTokenFormat: (token) => {
    if (!token || typeof token !== 'string') return false;
    // Basic JWT format check (3 parts separated by dots)
    const parts = token.split('.');
    return parts.length === 3;
  },

  // Check if backend server is accessible
  checkBackendHealth: async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch('http://localhost:8080/api/staff', {
        method: 'HEAD',
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      return response.status < 500;
    } catch (error) {
      return false;
    }
  }
};