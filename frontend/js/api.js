const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '/api/v1';

function getToken() {
  return localStorage.getItem('kisanbazaar_token');
}

function setToken(token) {
  if (token) localStorage.setItem('kisanbazaar_token', token);
  else localStorage.removeItem('kisanbazaar_token');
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
  isLoggedIn: () => !!getToken(),
};

api.auth = {
  register: (body) => api.post('/auth/register', body),
  login: (body) => api.post('/auth/login', body),
  me: () => api.get('/auth/me'),
};

api.categories = {
  list: () => api.get('/categories'),
  get: (id) => api.get('/categories/' + id),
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
  addItem: (productId, quantity = 1) => api.post('/cart/items', { productId, quantity }),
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
  updateStatus: (id, status) => api.patch('/orders/' + id, { status }),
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
