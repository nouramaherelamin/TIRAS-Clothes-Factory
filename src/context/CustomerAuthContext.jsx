import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';

const CustomerAuthContext = createContext(null);

export const CustomerAuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshCustomer = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/session');
      if (data?.user) {
        setCustomer(data.user);
      } else {
        setCustomer(null);
      }
    } catch {
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCustomer();
  }, [refreshCustomer]);

  const register = async ({ fullName, email, password, phone, company }) => {
    try {
      const data = await api.post('/api/auth/register', {
        fullName,
        email,
        password,
        phone,
        company,
      });
      setCustomer(data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed.' };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const data = await api.post('/api/auth/login', { email, password });
      setCustomer(data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Login failed.' };
    }
  };

  const updateProfile = async (payload) => {
    try {
      const data = await api.patch('/api/auth/profile', payload);
      setCustomer(data.user);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message || 'Profile update failed.' };
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Ignore
    } finally {
      setCustomer(null);
    }
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        loading,
        register,
        login,
        logout,
        updateProfile,
        refreshCustomer,
        isLoggedIn: !!customer,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return ctx;
};
