import { initAdminDashboardController } from './adminDashboard/adminDashboardController.js';

export async function renderAdminDashboard(container) {
  await initAdminDashboardController(container);
}

