const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '/api/v1';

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
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error?.message || res.statusText);
    err.status = res.status;
    err.code = data.error?.code;
    err.details = data.error?.details;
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
  register: (body) => api.post('/auth/register', body),
  login: (body) => api.post('/auth/login', body),
  loginOtp: (email, otp) => api.post('/auth/login-otp', { email, otp }),
  checkUser: (email) => api.post('/auth/check-user', { email }),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (body) => api.post('/auth/reset-password', body),
  changePassword: (body) => api.post('/auth/change-password', body),
  sendOtp: (email) => api.post('/auth/send-otp', { email }),
  verifyOtp: (email, otp) => api.post('/auth/verify-otp', { email, otp }),
};


api.categories = {
  list: () => api.get('/categories'),
  get: (id) => api.get('/categories/' + id),
};

api.upload = {
  image: async (file) => {
    const form = new FormData();
    form.append('image', file);
    const token = getToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(API_BASE + '/upload', {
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
    return api.get('/products' + (q ? '?' + q : ''));
  },
  get: (id) => api.get('/products/' + id),
  create: (body) => api.post('/products', body),
  update: (id, body) => api.patch('/products/' + id, body),
  delete: (id) => api.delete('/products/' + id),
  priceHistory: (id) => api.get('/products/' + id + '/price-history'),
};

api.cart = {
  get: () => api.get('/cart'),
  update: (body) => api.patch('/cart', body),
  addItem: (productId, quantity = 1, variantId = null) => api.post('/cart/items', { productId, quantity, variantId }),
  updateItem: (id, quantity) => api.patch('/cart/items/' + id, { quantity }),
  removeItem: (id) => api.delete('/cart/items/' + id),
};


api.coupons = {
  validate: (code, cartTotal) => api.post('/coupons/validate', { code, cartTotal }),
};

api.orders = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get('/orders' + (q ? '?' + q : ''));
  },
  get: (id) => api.get('/orders/' + id),
  create: (body) => api.post('/orders', body),
  slots: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get('/orders/slots' + (q ? '?' + q : ''));
  },
  updateStatus: (id, status) => api.patch('/orders/' + id, { status }),
  assignDelivery: (id, body) => api.post('/orders/' + id + '/assign', body),
  updateAssignment: (id, body) => api.patch('/orders/' + id + '/assignment', body),
  verifyOtp: (id, otp, proofOfDeliveryUrl) => api.post('/orders/' + id + '/verify-otp', { otp, proofOfDeliveryUrl }),
  downloadInvoice: async (id) => {
    const res = await fetch(`${API_BASE}/orders/${id}/invoice`, {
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
    return api.get('/returns' + (q ? '?' + q : ''));
  },
  create: (body) => api.post('/returns', body),
  updateStatus: (id, status) => api.patch('/returns/' + id, { status }),
};

api.reviews = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get('/reviews' + (q ? '?' + q : ''));
  },
  create: (body) => api.post('/reviews', body),
};

api.messages = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get('/messages' + (q ? '?' + q : ''));
  },
  send: (receiverId, text) => api.post('/messages', { receiverId, text }),
};

api.profile = {
  addresses: {
    list: () => api.get('/profile/addresses'),
    add: (body) => api.post('/profile/addresses', body),
    update: (id, body) => api.patch('/profile/addresses/' + id, body),
    remove: (id) => api.delete('/profile/addresses/' + id),
  },
  payments: {
    list: () => api.get('/profile/payments'),
    add: (body) => api.post('/profile/payments', body),
    remove: (id) => api.delete('/profile/payments/' + id),
  },
};

api.dashboard = {
  adminStats: () => api.get('/dashboard/admin/stats'),
  farmerStats: () => api.get('/dashboard/farmer/stats'),
};
