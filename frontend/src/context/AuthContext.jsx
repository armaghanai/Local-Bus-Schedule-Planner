import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingCount, setBookingCount] = useState(0);

  const refreshBookingCount = useCallback(async () => {
    try {
      const data = await apiRequest('/api/bookings');
      setBookingCount(data.bookings?.length || 0);
    } catch {
      setBookingCount(0);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        refreshBookingCount();
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshBookingCount]);

  const login = async (username, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    setUser(data.user);
    await refreshBookingCount();
    return data.user;
  };

  const register = async (username, password) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { username, password },
    });
    setUser(data.user);
    setBookingCount(0);
    return data.user;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setBookingCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        bookingCount,
        refreshBookingCount,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
