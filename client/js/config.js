export const AppConfig = {
  API_BASE_URL: process.env.NODE_ENV === 'production' && typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL 
                ? import.meta.env.VITE_API_URL 
                : '/api/v1',
  FRONTEND_APP_URL: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FRONTEND_APP_URL) || 'http://localhost:8080',
  ADMIN_APP_URL: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_APP_URL) || 'http://localhost:8081',
  ENDPOINTS: {
    AUTH: {
      REGISTER: '/auth/register',
      LOGIN: '/auth/login',
      LOGIN_OTP: '/auth/login-otp',
      CHECK_USER: '/auth/check-user',
      ME: '/auth/me',
      FORGOT_PASSWORD: '/auth/forgot-password',
      RESET_PASSWORD: '/auth/reset-password',
      CHANGE_PASSWORD: '/auth/change-password',
      SEND_OTP: '/auth/send-otp',
      VERIFY_OTP: '/auth/verify-otp'
    },
    CATEGORIES: {
      BASE: '/categories'
    },
    PRODUCTS: {
      BASE: '/products'
    },
    CART: {
      BASE: '/cart',
      ITEMS: '/cart/items'
    },
    COUPONS: {
      VALIDATE: '/coupons/validate'
    },
    ORDERS: {
      BASE: '/orders',
      SLOTS: '/orders/slots',
      ASSIGN: (id) => `/orders/${id}/assign`,
      ASSIGNMENT: (id) => `/orders/${id}/assignment`,
      VERIFY_OTP: (id) => `/orders/${id}/verify-otp`,
      INVOICE: (id) => `/orders/${id}/invoice`,
    },
    RETURNS: {
      BASE: '/returns'
    },
    REVIEWS: {
      BASE: '/reviews'
    },
    MESSAGES: {
      BASE: '/messages'
    },
    PROFILE: {
      ADDRESSES: '/profile/addresses',
      PAYMENTS: '/profile/payments'
    },
    CONFIG: {
      FEES: '/config/fees',
      RETURN_POLICY: '/config/return-policy'
    },
    UPLOAD: {
      IMAGE: '/upload'
    },
    DASHBOARD: {
      ADMIN_STATS: '/dashboard/admin/stats',
      FARMER_STATS: '/dashboard/farmer/stats'
    }
  }
};