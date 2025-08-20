'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tokenUtils } from '@/lib/utils';

export default function ProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const token = tokenUtils.getToken();
      
      if (!token) {
        router.replace('/login');
        return;
      }

      // Validate token format
      if (!tokenUtils.isValidTokenFormat(token)) {
        tokenUtils.removeToken();
        router.replace('/login');
        return;
      }

      // First check if backend is accessible
      const backendHealthy = await tokenUtils.checkBackendHealth();

      if (!backendHealthy) {
        // Backend is not accessible, allow access based on token format only
        setIsAuthenticated(true);
        setIsLoading(false);
        return;
      }

      try {
        // Add timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        // Validate token with backend by making a test API call
        const response = await fetch('http://localhost:8080/api/staff', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          // Token is valid
          setIsAuthenticated(true);
        } else if (response.status === 401) {
          // Token is explicitly invalid (401 Unauthorized)
          tokenUtils.removeToken();
          router.replace('/login');
          return;
        } else {
          // Other error status codes - allow access but log the issue
          setIsAuthenticated(true);
        }
      } catch (error) {
        // Network error, timeout, or server issue - allow access
        setIsAuthenticated(true);
      }
      
      setIsLoading(false);
    };

    // Check authentication immediately
    checkAuth();

    // Set up interval to periodically check token validity
    const authCheckInterval = setInterval(() => {
      if (!tokenUtils.hasToken()) {
        router.replace('/login');
      }
    }, 600000); // Check every 10 minutes

    return () => clearInterval(authCheckInterval);
  }, [router]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show login redirect message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Redirecting to login...</h2>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  // Return children if authenticated
  return children;
}
