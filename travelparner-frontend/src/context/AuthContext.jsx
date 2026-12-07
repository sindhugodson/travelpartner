import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import authService from '../services/auth.service';

/**
 * AuthContext — provides the current user and auth actions to the entire app.
 * Wrap the app with <AuthProvider> and consume via useAuth() hook.
 */
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (user) {
      setCurrentUser(user);
    }
    setLoading(false);

    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && authService.getToken()) {
          authService.logout();
          setCurrentUser(null);
        }
        return Promise.reject(error);
      }
    );

    return () => axios.interceptors.response.eject(interceptorId);
  }, []);

  const login = async (username, password) => {
    const data = await authService.login(username, password);
    setCurrentUser(data);
    return data;
  };

  const loginWithGoogle = async (payload) => {
    const data = await authService.googleLogin(payload);
    setCurrentUser(data);
    return data;
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const updateCurrentUser = (updates) => {
    const updatedUser = authService.updateCurrentUser(updates);
    if (updatedUser) setCurrentUser(updatedUser);
  };

  const hasRole = (role) => {
    if (!currentUser || !currentUser.roles) return false;
    return currentUser.roles.includes(role);
  };

  const value = {
    currentUser,
    login,
    loginWithGoogle,
    logout,
    updateCurrentUser,
    hasRole,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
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

export default AuthContext;
