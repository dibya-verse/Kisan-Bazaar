/**
 * Centralized Color System for KisanBazaar
 * Used for consistency across UI components and easy debugging.
 */

export const colors = {
  brand: {
    green: '#16a34a', // green-600
    dark: '#14532d',  // green-900
    light: '#f0fdf4', // green-50
    accent: '#facc15' // yellow-400
  },
  status: {
    pending: { bg: '#fef9c3', text: '#a16207' },    // yellow-100/700
    accepted: { bg: '#dbeafe', text: '#1d4ed8' },   // blue-100/700
    dispatched: { bg: '#e0e7ff', text: '#4338ca' }, // indigo-100/700
    delivered: { bg: '#dcfce7', text: '#15803d' },  // green-100/800
    cancelled: { bg: '#fee2e2', text: '#b91c1c' }   // red-100/700
  },
  neutral: {
    white: '#ffffff',
    gray50: '#f9fafb',
    gray100: '#f3f4f6',
    gray400: '#9ca3af',
    gray900: '#111827'
  }
};

/**
 * Utility to get status styles for a given order status
 */
export function getStatusStyle(status) {
  return colors.status[status] || { bg: '#f3f4f6', text: '#4b5563' };
}
