const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const openApiSpec = require('../openapi.json');

const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const categoriesRoutes = require('./routes/categories');
const productsRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const couponsRoutes = require('./routes/coupons');
const ordersRoutes = require('./routes/orders');
const reviewsRoutes = require('./routes/reviews');
const messagesRoutes = require('./routes/messages');
const profileRoutes = require('./routes/profile');
const dashboardRoutes = require('./routes/dashboard');
const returnsRoutes = require('./routes/returns');
const configRoutes = require('./routes/config');

const app = express();

app.set('jwtSecret', config.jwtSecret);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (config.frontendUrls.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(requestLogger);

const rateLimitJson = (message) => (req, res) => {
  res.status(429).json({ success: false, error: { code: 'RATE_LIMIT', message, details: [] } });
};
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  handler: rateLimitJson('Too many login attempts'),
});
const otpSendLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  handler: rateLimitJson('Too many OTP requests, try again later'),
});
const otpVerifyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  handler: rateLimitJson('Too many OTP verification attempts, try again later'),
});
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  handler: rateLimitJson('Too many requests'),
});

app.use('/upload', express.static(path.join(__dirname, '../upload')));

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'KisanBazaar API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
}));
app.get('/api-docs.json', (req, res) => res.json(openApiSpec));

app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth/send-otp', otpSendLimiter);
app.use('/api/v1/auth/verify-otp', otpVerifyLimiter);
app.use('/api/v1/auth/login-otp', otpVerifyLimiter);
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/coupons', couponsRoutes);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/reviews', reviewsRoutes);
app.use('/api/v1/messages', messagesRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/returns', returnsRoutes);
app.use('/api/v1/config', configRoutes);

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'API route not found', details: [] } });
  }
  next();
});

app.use(errorHandler);

function tryListen(port, maxAttempts = 10) {
  const server = app.listen(port, () => {
    console.log(`KisanBazaar API running on http://localhost:${port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && maxAttempts > 0) {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      server.close(() => tryListen(port + 1, maxAttempts - 1));
    } else {
      console.error(err);
      process.exit(1);
    }
  });
}

tryListen(config.port);
