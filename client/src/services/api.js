import axios from 'axios';

// Axios instance + one function per endpoint. Every function returns the `data` part of
// the { success, data, message } response, so components never touch raw responses.

const TOKEN_KEY = 'swish_token'; // the JWT is the only thing stored in localStorage
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Expired or invalid session: clear it and let AuthContext send the user to login.
    if (err.response?.status === 401 && getToken() && !err.config?.url?.startsWith('/auth/login')) {
      clearToken();
      window.dispatchEvent(new Event('swish:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ERR_NETWORK') return 'Cannot reach the server. Check your connection and try again.';
  if (err.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  return err.message || 'Something went wrong';
}

// { fieldName: message } for inline form errors
export function getFieldErrors(err) {
  const out = {};
  (err.response?.data?.errors || []).forEach((e) => { if (!out[e.field]) out[e.field] = e.message; });
  return out;
}

const unwrap = (promise) => promise.then((res) => res.data.data);
const toForm = (obj) => {
  const f = new FormData();
  Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null) f.append(k, v); });
  return f;
};

export const authApi = {
  register: (body) => unwrap(api.post('/auth/register', body)),
  login: (body) => unwrap(api.post('/auth/login', body)),
  me: () => unwrap(api.get('/auth/me')),
  forgotPassword: (email) => unwrap(api.post('/auth/forgot-password', { email })),
  resetPassword: (token, password) => unwrap(api.post('/auth/reset-password', { token, password })),
  verifyRecoveryEmail: (token) => unwrap(api.post('/auth/verify-recovery-email', { token })),
  resendRecoveryVerification: () => unwrap(api.post('/auth/resend-recovery-verification')),
  changeRecoveryEmail: (recoveryEmail, password) => unwrap(api.put('/auth/recovery-email', { recoveryEmail, password })),
};

export const usersApi = {
  get: (id) => unwrap(api.get(`/users/${id}`)),
  posts: (id, params) => unwrap(api.get(`/users/${id}/posts`, { params })),
  updateProfile: (fields) => unwrap(api.put('/users/profile', toForm(fields))),
  follow: (id) => unwrap(api.post(`/users/${id}/follow`)),
  unfollow: (id) => unwrap(api.delete(`/users/${id}/follow`)),
  followers: (id) => unwrap(api.get(`/users/${id}/followers`)),
  following: (id) => unwrap(api.get(`/users/${id}/following`)),
};

export const postsApi = {
  feed: (params) => unwrap(api.get('/posts', { params })),
  get: (id) => unwrap(api.get(`/posts/${id}`)),
  create: ({ image, caption }, onProgress) =>
    unwrap(api.post('/posts', toForm({ image, caption }), {
      onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / (e.total || e.loaded || 1))),
    })),
  update: (id, caption) => unwrap(api.put(`/posts/${id}`, { caption })),
  remove: (id) => unwrap(api.delete(`/posts/${id}`)),
  like: (id) => unwrap(api.post(`/posts/${id}/like`)),
};

export const commentsApi = {
  list: (postId) => unwrap(api.get(`/comments/${postId}`)),
  create: (post, text) => unwrap(api.post('/comments', { post, text })),
  remove: (id) => unwrap(api.delete(`/comments/${id}`)),
};

export const exploreApi = { get: () => unwrap(api.get('/explore')) };

export const notificationsApi = {
  list: (params) => unwrap(api.get('/notifications', { params })),
  unreadCount: () => unwrap(api.get('/notifications/unread-count')),
  markRead: (id) => unwrap(api.put(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.put('/notifications/read-all')),
};

export const reportsApi = { create: (post, reason) => unwrap(api.post('/reports', { post, reason })) };

export const adminApi = {
  stats: () => unwrap(api.get('/admin/stats')),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  verifyUser: (id) => unwrap(api.put(`/admin/users/${id}/verify`)),
  suspendUser: (id) => unwrap(api.put(`/admin/users/${id}/suspend`)),
  posts: (params) => unwrap(api.get('/admin/posts', { params })),
  removePost: (id) => unwrap(api.delete(`/admin/posts/${id}`)),
  reports: (params) => unwrap(api.get('/admin/reports', { params })),
  reviewReport: (id, action) => unwrap(api.put(`/admin/reports/${id}`, { action })),
};

export default api;
