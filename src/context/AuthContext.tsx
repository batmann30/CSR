import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Organization } from '../types';
import { api, authStorage } from '../api';

interface AuthContextType {
  user: User | null;
  organization: Organization | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { email: string; password?: string }) => Promise<{ user: User; organization: Organization | null }>;
  signup: (formData: any) => Promise<{ user: User; organization: Organization | null }>;
  logout: () => void;
  quickLogin: (email: string, password?: string) => Promise<{ user: User; organization: Organization | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [token, setToken] = useState<string | null>(authStorage.getToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = async () => {
    try {
      const storedToken = authStorage.getToken();
      if (!storedToken) {
        setUser(null);
        setOrganization(null);
        setIsLoading(false);
        return;
      }
      const data = await api.auth.me();
      setUser(data.user);
      setOrganization(data.organization || null);
    } catch (err) {
      console.error('Session validation error:', err);
      authStorage.clearToken();
      setUser(null);
      setOrganization(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (credentials: { email: string; password?: string }) => {
    setIsLoading(true);
    try {
      const res = await api.auth.login(credentials);
      authStorage.setToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setOrganization(res.organization || null);
      return { user: res.user, organization: res.organization || null };
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (formData: any) => {
    setIsLoading(true);
    try {
      const res = await api.auth.signup(formData);
      authStorage.setToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setOrganization(res.organization || null);
      return { user: res.user, organization: res.organization || null };
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (email: string, password?: string) => {
    return await login({ email, password: password || 'password123' });
  };

  const logout = () => {
    authStorage.clearToken();
    setToken(null);
    setUser(null);
    setOrganization(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        logout,
        quickLogin,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
