require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || (!isProduction ? 'dev-secret' : null);
if (isProduction && !jwtSecret) {
  console.error('FATAL: JWT_SECRET must be set in production.');
  process.exit(1);
}

const defaultDevOrigins = [
  'http://localhost:8080',
  'http://localhost:8081',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:8080',
  'http://127.0.0.1:8081',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

const frontendUrlsEnv = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || '').trim();
const frontendUrls = frontendUrlsEnv
  ? frontendUrlsEnv.split(',').map((url) => url.trim()).filter(Boolean)
  : defaultDevOrigins;

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  jwtSecret,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8080',
  frontendUrls,
};
