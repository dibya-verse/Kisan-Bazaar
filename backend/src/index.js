const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const openApiSpec = require('../openapi.json');

const authRoutes = require('./routes/auth');
const categoriesRoutes = require('./routes/categories');
const productsRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const couponsRoutes = require('./routes/coupons');
const ordersRoutes = require('./routes/orders');
const reviewsRoutes = require('./routes/reviews');
const messagesRoutes = require('./routes/messages');

const app = express();

app.set('jwtSecret', config.jwtSecret);

app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'KisanBazaar API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
}));
app.get('/api-docs.json', (req, res) => res.json(openApiSpec));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/coupons', couponsRoutes);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/reviews', reviewsRoutes);
app.use('/api/v1/messages', messagesRoutes);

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
