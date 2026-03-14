/**
 * Centralized API base URL and endpoint paths for admin app.
 * Keep in sync with client/js/config.js for consistency.
 */
export const AppConfig = {
  API_BASE_URL:
    typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
      ? import.meta.env.VITE_API_URL
      : "/api/v1",
  ENDPOINTS: {
    AUTH: {
      REGISTER: "/auth/register",
      LOGIN: "/auth/login",
      LOGIN_OTP: "/auth/login-otp",
      CHECK_USER: "/auth/check-user",
      ME: "/auth/me",
      FORGOT_PASSWORD: "/auth/forgot-password",
      RESET_PASSWORD: "/auth/reset-password",
      CHANGE_PASSWORD: "/auth/change-password",
      SEND_OTP: "/auth/send-otp",
      // Backend has no POST /auth/verify-otp; use LOGIN_OTP for OTP verification (login + post-registration).
      VERIFY_OTP: "/auth/verify-otp",
    },
    CATEGORIES: { BASE: "/categories", BY_ID: (id) => `/categories/${id}` },
    PRODUCTS: { BASE: "/products" },
    CART: { BASE: "/cart", ITEMS: "/cart/items" },
    COUPONS: {
      BASE: "/coupons",
      BY_ID: (id) => `/coupons/${id}`,
      VALIDATE: "/coupons/validate",
    },
    ORDERS: {
      BASE: "/orders",
      SLOTS: "/orders/slots",
      ASSIGN: (id) => `/orders/${id}/assign`,
      ASSIGNMENT: (id) => `/orders/${id}/assignment`,
      VERIFY_OTP: (id) => `/orders/${id}/verify-otp`,
      INVOICE: (id) => `/orders/${id}/invoice`,
    },
    RETURNS: { BASE: "/returns" },
    REVIEWS: { BASE: "/reviews" },
    MESSAGES: { BASE: "/messages" },
    PROFILE: {
      ADDRESSES: "/profile/addresses",
      PAYMENTS: "/profile/payments",
    },
    UPLOAD: { IMAGE: "/upload" },
    DASHBOARD: {
      ADMIN_STATS: "/dashboard/admin/stats",
      FARMER_STATS: "/dashboard/farmer/stats",
    },
    CONFIG: {
      FEES: "/config/fees",
    },
  },
};
