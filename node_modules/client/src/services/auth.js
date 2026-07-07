const TOKEN_KEY = 'token';
const USER_KEY = 'user';
const STORAGE_KEY = 'authStorage';

const getStorage = () => {
  const storageType = localStorage.getItem(STORAGE_KEY);
  return storageType === 'session' ? sessionStorage : localStorage;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getHomePath = (user = getStoredUser()) => (user?.role === 'admin' ? '/admin' : '/employee');

export const setSession = ({ token, user }, remember = false) => {
  clearSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(STORAGE_KEY, remember ? 'local' : 'session');
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(STORAGE_KEY);
};

export const decodeToken = (token = getToken()) => {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(normalized));
  } catch {
    return null;
  }
};

export const isTokenExpired = (token = getToken()) => {
  const decoded = decodeToken(token);
  if (!decoded?.exp) return true;
  return decoded.exp * 1000 <= Date.now();
};

export const isAuthenticated = () => Boolean(getToken() && getStoredUser() && !isTokenExpired());

export const activeStorage = getStorage;
