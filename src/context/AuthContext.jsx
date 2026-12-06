import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getStoredToken, setStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [providerProfile, setProviderProfile] = useState(null);
  const [walletBalancePkr, setWalletBalancePkr] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setProviderProfile(null);
      setWalletBalancePkr(0);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProviderProfile(data.providerProfile || null);
      setWalletBalancePkr(data.walletBalancePkr ?? 0);
      return data.user;
    } catch {
      setStoredToken('');
      setToken('');
      setUser(null);
      setProviderProfile(null);
      setWalletBalancePkr(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const updateAuthSession = useCallback(({ token: nextToken, user: nextUser, providerProfile: nextProvider }) => {
    if (nextToken) {
      setStoredToken(nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      setUser(nextUser);
    }
    if (nextProvider !== undefined) {
      setProviderProfile(nextProvider || null);
    }
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    await refreshMe();
    return data;
  }, [refreshMe]);

  const googleLogin = useCallback(async (idToken) => {
    const { data } = await api.post('/auth/google', { idToken });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    await refreshMe();
    return data;
  }, [refreshMe]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(null);
    await refreshMe();
    return data;
  }, [refreshMe]);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await api.post('/auth/logout');
      }
    } catch {
      // Stateless logout fallback
    } finally {
      setStoredToken('');
      setToken('');
      setUser(null);
      setProviderProfile(null);
      setWalletBalancePkr(0);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        providerProfile,
        setProviderProfile,
        walletBalancePkr,
        setWalletBalancePkr,
        loading,
        login,
        googleLogin,
        register,
        logout,
        refreshMe,
        updateAuthSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
