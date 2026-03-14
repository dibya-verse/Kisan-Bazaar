import { api } from '../api.js';
import { navigateTo } from '../router.js';

export function requireAuth({ roles = [], loginPath = '#/login-consumer', fallbackPath = '#/' } = {}) {
  if (!api.isLoggedIn()) {
    navigateTo(loginPath);
    return null;
  }

  const user = api.getStoredUser();
  if (!user) {
    navigateTo(loginPath);
    return null;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    navigateTo(fallbackPath);
    return null;
  }

  return user;
}
