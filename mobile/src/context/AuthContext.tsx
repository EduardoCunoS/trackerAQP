// mobile/src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getProfile as apiGetProfile,
} from '../services/authService';
import { initTokens, onLoggedOut } from '../api/tokenStore';
import { Profile, Credentials } from '../types';

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (creds: Credentials) => Promise<void>;
  signUp: (data: FormData | { first_name: string; last_name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const profile = await apiGetProfile();
      setUser(profile);
    } catch (e) {
      console.warn('No se pudo obtener el perfil de usuario:', e);
      setUser(null);
    }
  };

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const { access, refresh } = await initTokens();
        if (access || refresh) {
          await refreshUser();
        }
      } catch (e) {
        console.warn('Error inicializando autenticación:', e);
      } finally {
        setLoading(false);
      }
    };

    bootstrapAsync();

    const unsubscribe = onLoggedOut(() => {
      setUser(null);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const signIn = async (creds: Credentials) => {
    const res = await apiLogin(creds);
    if (res.profile) {
      setUser(res.profile);
    } else {
      await refreshUser();
    }
  };

  const signUp = async (data: FormData | { first_name: string; last_name: string; email: string; password: string }) => {
    await apiRegister(data);
  };

  const signOut = async () => {
    await apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        signIn,
        signUp,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};

export default AuthContext;
