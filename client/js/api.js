import { AppConfig } from './config.js';

const API_BASE = AppConfig.API_BASE_URL;
const EP = AppConfig.ENDPOINTS;

/** Resolve product image URL (for same- or cross-origin). Use for img src. */
export function getImageSrc(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';
  const origin = base ? base.replace(/\/api\/v1\/?$/, '') : '';
  return origin ? origin + url : url;
}

const USER_KEY = 'kisanbazaar_user';

function getToken() {
  return localStorage.getItem('kisanbazaar_token');
}

function setToken(token) {
  if (token) localStorage.setItem('kisanbazaar_token', token);
  else localStorage.removeItem('kisanbazaar_token');
}

function getStoredUser() {
  try {
    const s = localStorage.getItem(USER_KEY);
    return s ? JSON.parse(s) : null;
  } catch (_) {
    return null;
  }
}

function setStoredUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

function getAuthHeaders() {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request(method, path, body = null) {
  const opts = { method, headers: getAuthHeaders() };
  if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(API_BASE + path, opts);
  let data = {};
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => ({}));
  }
  if (!res.ok) {
    const message = data?.error?.message || res.statusText || 'Request failed';
    const err = new Error(message);
    err.status = res.status;
    err.code = data?.error?.code;
    err.details = data?.error?.details;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
  getToken,
  setToken,
  getStoredUser,
  setStoredUser,
  isLoggedIn: () => !!getToken(),
  isFarmer: () => {
    const u = getStoredUser();
    return u && (u.role === 'farmer' || u.role === 'admin');
  },
  logout: () => {
    setToken(null);
    setStoredUser(null);
  },
};

api.auth = {
  register: (body) => api.post(EP.AUTH.REGISTER, body),
  login: (body) => api.post(EP.AUTH.LOGIN, body),
  loginOtp: (identifier, otp) => {
    const body = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) ? { email: identifier, otp } : { email: identifier, phone: identifier, otp };
    return api.post(EP.AUTH.LOGIN_OTP, body);
  },
  checkUser: (email) => api.post(EP.AUTH.CHECK_USER, { email }),
  me: () => api.get(EP.AUTH.ME),
  forgotPassword: (email) => api.post(EP.AUTH.FORGOT_PASSWORD, { email }),
  resetPassword: (body) => api.post(EP.AUTH.RESET_PASSWORD, body),
  changePassword: (body) => api.post(EP.AUTH.CHANGE_PASSWORD, body),
  sendOtp: (identifier) => {
    const body = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) ? { email: identifier } : { phone: identifier };
    return api.post(EP.AUTH.SEND_OTP, body);
  },
  verifyOtp: (email, otp) => api.post(EP.AUTH.VERIFY_OTP, { email, otp }),
};


api.categories = {
  list: () => api.get(EP.CATEGORIES.BASE),
  get: (id) => api.get(`${EP.CATEGORIES.BASE}/${id}`),
};

api.upload = {
  image: async (file) => {
    const form = new FormData();
    form.append('image', file);
    const token = getToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(API_BASE + EP.UPLOAD.IMAGE, {
      method: 'POST',
      headers,
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error?.message || res.statusText);
      err.status = res.status;
      err.code = data.error?.code;
      throw err;
    }
    return data;
  },
};

api.products = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.PRODUCTS.BASE + (q ? '?' + q : ''));
  },
  get: (id) => api.get(`${EP.PRODUCTS.BASE}/${id}`),
  create: (body) => api.post(EP.PRODUCTS.BASE, body),
  update: (id, body) => api.patch(`${EP.PRODUCTS.BASE}/${id}`, body),
  delete: (id) => api.delete(`${EP.PRODUCTS.BASE}/${id}`),
  priceHistory: (id) => api.get(`${EP.PRODUCTS.BASE}/${id}/price-history`),
};

api.cart = {
  get: () => api.get(EP.CART.BASE),
  update: (body) => api.patch(EP.CART.BASE, body),
  addItem: (productId, quantity = 1, variantId = null) => api.post(`${EP.CART.ITEMS}`, { productId, quantity, variantId }),
  updateItem: (id, quantity) => api.patch(`${EP.CART.ITEMS}/${id}`, { quantity }),
  removeItem: (id) => api.delete(`${EP.CART.ITEMS}/${id}`),
};


api.config = {
  getFees: () => api.get(EP.CONFIG?.FEES ?? '/config/fees'),
  getReturnPolicy: () => api.get(EP.CONFIG?.RETURN_POLICY ?? '/config/return-policy'),
};

api.coupons = {
  validate: (code, cartTotal) => api.post(EP.COUPONS.VALIDATE, { code, cartTotal }),
};

api.orders = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.ORDERS.BASE + (q ? '?' + q : ''));
  },
  get: (id) => api.get(`${EP.ORDERS.BASE}/${id}`),
  create: (body) => api.post(EP.ORDERS.BASE, body),
  slots: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.ORDERS.SLOTS + (q ? '?' + q : ''));
  },
  updateStatus: (id, status) => api.patch(`${EP.ORDERS.BASE}/${id}`, { status }),
  assignDelivery: (id, body) => api.post(EP.ORDERS.ASSIGN(id), body),
  updateAssignment: (id, body) => api.patch(EP.ORDERS.ASSIGNMENT(id), body),
  verifyOtp: (id, otp, proofOfDeliveryUrl) => api.post(EP.ORDERS.VERIFY_OTP(id), { otp, proofOfDeliveryUrl }),
  downloadInvoice: async (id) => {
    const res = await fetch(`${API_BASE}${EP.ORDERS.INVOICE(id)}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to download invoice');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice-${id.slice(-6).toUpperCase()}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    if (a.parentNode) a.parentNode.removeChild(a);
  },
};

api.returns = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.RETURNS.BASE + (q ? '?' + q : ''));
  },
  create: (body) => api.post(EP.RETURNS.BASE, body),
  updateStatus: (id, status) => api.patch(`${EP.RETURNS.BASE}/${id}`, { status }),
};

api.reviews = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.REVIEWS.BASE + (q ? '?' + q : ''));
  },
  create: (body) => api.post(EP.REVIEWS.BASE, body),
};

api.messages = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(EP.MESSAGES.BASE + (q ? '?' + q : ''));
  },
  send: (receiverId, text) => api.post(EP.MESSAGES.BASE, { receiverId, text }),
};

api.profile = {
  addresses: {
    list: () => api.get(EP.PROFILE.ADDRESSES),
    add: (body) => api.post(EP.PROFILE.ADDRESSES, body),
    update: (id, body) => api.patch(`${EP.PROFILE.ADDRESSES}/${id}`, body),
    remove: (id) => api.delete(`${EP.PROFILE.ADDRESSES}/${id}`),
  },
  payments: {
    list: () => api.get(EP.PROFILE.PAYMENTS),
    add: (body) => api.post(EP.PROFILE.PAYMENTS, body),
    update: (id, body) => api.patch(`${EP.PROFILE.PAYMENTS}/${id}`, body),
    remove: (id) => api.delete(`${EP.PROFILE.PAYMENTS}/${id}`),
  },
};

api.dashboard = {
  adminStats: () => api.get(EP.DASHBOARD.ADMIN_STATS),
  farmerStats: () => api.get(EP.DASHBOARD.FARMER_STATS),
};
