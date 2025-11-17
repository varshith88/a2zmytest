import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';

export type UserRole = 'admin' | 'hr' | 'candidate' | 'admin_supervisor' | 'company';

interface Company {
  id: string;
  name: string;
  logo_url?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyId?: string;
  company?: Company;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasRole: (roles: UserRole[]) => boolean;
  refetchUser: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for demonstration
const mockUsers: User[] = [
  {
    id: '1',
    name: 'System Admin',
    email: 'admin@a2zmytest.com',
    role: 'admin'
  },
  {
    id: '2',
    name: 'HR Manager',
    email: 'hr@techcorp.com',
    role: 'hr',
    companyId: 'comp1',
    company: {
      id: 'comp1',
      name: 'TechCorp Solutions'
    }
  },
  {
    id: '3',
    name: 'John Candidate',
    email: 'john@example.com',
    role: 'candidate'
  }
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const logout = useCallback(() => {
    console.log("Logging out user");
    setUser(null);
    setIsAuthenticated(false);
    setToken(null);
    localStorage.removeItem('access_token');
    localStorage.removeItem('user'); // Clear the user from storage
  }, []);

  // Helper function to decode and set user from token
  const decodeAndSetUser = useCallback((jwtToken: string) => {
    try {
      const decoded: any = jwtDecode(jwtToken);
      console.log("Decoded token:", decoded);
      const userRole: UserRole = decoded.roles[0] as UserRole;

      const newUser: User = {
        id: decoded.id || '',
        name: decoded.name || decoded.sub.split('@')[0],
        email: decoded.sub,
        role: userRole,
        companyId: decoded.company_id || undefined,
        company: decoded.company || undefined,
      };
      setUser(newUser);
      setIsAuthenticated(true);
      setToken(jwtToken);
      localStorage.setItem('user', JSON.stringify(newUser)); // Store user in localStorage
      console.log("User authenticated and stored:", newUser);
      console.log("User companyId:", newUser.companyId);
    } catch (error) {
      console.error("Failed to decode token", error);
      setUser(null);
      setIsAuthenticated(false);
      setToken(null);
      localStorage.removeItem('access_token');
    }
  }, []);

  // Login function defined as a regular function, not using useCallback
  // This avoids circular dependencies
  function login(email: string, password: string): Promise<boolean> {
    console.log("Attempting login for:", email);
    setIsLoading(true);
    console.log("Frontend API_BASE_URL:", API_BASE_URL); // Debugging line
    return new Promise((resolve) => {
      fetch(`${API_BASE_URL}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `username=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
      })
        .then(response => {
          console.log("Login response status:", response.status);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          console.log("Login successful, token received");
          const newToken = data.access_token;
          localStorage.setItem('access_token', newToken);
          decodeAndSetUser(newToken);
          setIsLoading(false);
          resolve(true);
        })
        .catch(error => {
          console.error("Login failed", error);
          setUser(null);
          setIsAuthenticated(false);
          setToken(null);
          setIsLoading(false);
          resolve(false);
        });
    });
  }

  // Function to fetch current user using token
  const fetchCurrentUser = useCallback(async () => {
    console.log("Fetching current user...");
    setIsLoading(true);
    const storedToken = localStorage.getItem('access_token');
    
    if (storedToken) {
      try {
        const response = await fetch(`${API_BASE_URL}/me/`, {
          headers: {
            'Authorization': `Bearer ${storedToken}`,
          },
        });
        
        if (response.ok) {
          const userData = await response.json();
          console.log("User data retrieved successfully:", userData);
          // When fetching user, we need to create the user object correctly
          const userRole: UserRole = userData.role as UserRole;
          const newUser: User = {
            id: userData.id,
            name: userData.name,
            email: userData.email,
            role: userRole,
            companyId: userData.company_id,
            company: userData.company,
          };
          setUser(newUser);
          setIsAuthenticated(true);
          setToken(storedToken);
        } else {
          console.error("Failed to fetch current user data", response.status);
          logout();
        }
      } catch (error) {
        console.error("Error fetching current user data", error);
        logout();
      }
    } else {
      console.log("No token available for fetching user");
    }

    setIsLoading(false);
  }, [decodeAndSetUser, logout]);

  // Function to refresh user data and token
  const refetchUser = useCallback(async () => {
    console.log("Explicitly refetching user and refreshing token...");
    setIsLoading(true);
    await fetchCurrentUser();
    setIsLoading(false);
  }, [fetchCurrentUser]);

  // Function to refresh token
  const refreshToken = useCallback(async (): Promise<boolean> => {
    // This function is called when an API request fails with a 401 error.
    // Since we don't have a real refresh token, we log the user out.
    console.log("Token expired or invalid. Logging out.");
    logout();
    return false;
  }, [logout]);

  // Initialize auth state on component mount
  useEffect(() => {
    const initAuth = async () => {
      console.log("Initializing authentication...");
      setIsLoading(true);
      const storedToken = localStorage.getItem('access_token');
      
      if (storedToken) {
        console.log("Found stored token, validating...");
        try {
          // Try to validate the token and get user data
          const response = await fetch(`${API_BASE_URL}/me/`, {
            headers: {
              'Authorization': `Bearer ${storedToken}`,
            },
          });
          
          if (response.ok) {
            // Token is valid, we can proceed to set the user.
            // We can either decode the token or use the data from /users/me if it's more up-to-date.
            console.log("Token is valid, setting user from stored token.");
            decodeAndSetUser(storedToken);
          } else {
            // Token is invalid or expired, log the user out.
            console.log("Stored token is invalid. Logging out.");
            logout();
          }
        } catch (error) {
          console.error("Error during authentication initialization", error);
          logout();
        }
      } else {
        console.log("No stored token found");
      }
      
      setIsLoading(false);
    };
    
    initAuth();
  }, [decodeAndSetUser, logout]);  // Note: we removed login from dependencies

  const hasRole = useCallback((roles: UserRole[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  }, [user]);

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      logout,
      isLoading,
      isAuthenticated,
      hasRole,
      refetchUser,
      refreshToken
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
