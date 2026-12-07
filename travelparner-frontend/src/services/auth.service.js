import axios from 'axios';

const API_URL = '/api/auth/';

/**
 * Authentication service — handles login, registration, and token storage.
 * JWT is stored in localStorage under the key 'tripnest_user'.
 */
const register = (username, email, password, firstName, lastName, phone) => {
  return axios.post(API_URL + 'signup', {
    username,
    email,
    password,
    firstName,
    lastName,
    phone,
  });
};

const login = (username, password) => {
  return axios
    .post(API_URL + 'signin', { username, password })
    .then((response) => {
      if (response.data.token) {
        localStorage.setItem('tripnest_user', JSON.stringify(response.data));
      }
      return response.data;
    });
};

const logout = () => {
  localStorage.removeItem('tripnest_user');
};

const getCurrentUser = () => {
  const storedUser = localStorage.getItem('tripnest_user');
  if (!storedUser) return null;

  try {
    const user = JSON.parse(storedUser);
    return user && typeof user === 'object' ? user : null;
  } catch {
    logout();
    return null;
  }
};

const updateCurrentUser = (updates) => {
  const user = getCurrentUser();
  if (!user) return null;
  const updatedUser = { ...user, ...updates };
  localStorage.setItem('tripnest_user', JSON.stringify(updatedUser));
  return updatedUser;
};

const googleLogin = (payload) => {
  return axios.post(API_URL + 'oauth2/google', payload).then((response) => {
    if (response.data.token) {
      localStorage.setItem('tripnest_user', JSON.stringify(response.data));
    }
    return response.data;
  });
};

const getToken = () => {
  const user = getCurrentUser();
  return typeof user?.token === 'string' && user.token ? user.token : null;
};

const authService = {
  register,
  login,
  googleLogin,
  logout,
  getCurrentUser,
  updateCurrentUser,
  getToken,
};

export default authService;
