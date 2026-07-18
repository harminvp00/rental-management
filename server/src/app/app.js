import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { config } from '../config/environment.js';
import logger from '../common/logger/logger.js';
import { errorHandler } from '../common/middleware/errorHandler.js';
import { NotFoundError } from '../common/errors/AppError.js';

import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from '../modules/auth/auth.routes.js';
import usersRoutes from '../modules/users/users.routes.js';
import addressesRoutes from '../modules/addresses/addresses.routes.js';
import categoriesRoutes from '../modules/categories/categories.routes.js';
import productsRoutes from '../modules/products/products.routes.js';
import productVariantsRoutes from '../modules/productVariants/productVariants.routes.js';
import rentalPeriodsRoutes from '../modules/rentalPeriods/rentalPeriods.routes.js';
import priceListsRoutes from '../modules/priceLists/priceLists.routes.js';
import inventoryRoutes from '../modules/inventory/inventory.routes.js';
import cartRoutes from '../modules/cart/cart.routes.js';
import quotationsRoutes from '../modules/quotations/quotations.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security HTTP Headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.app.corsOrigin,
  credentials: true
}));

// Body parsers & Cookie parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(config.app.cookieSecret));

// Response Compression
app.use(compression());

// Request HTTP Logging with pino-http
app.use(pinoHttp({
  logger,
  customLogLevel(req, res, err) {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  }
}));

// Static uploads serving
app.use('/uploads', express.static(path.resolve(__dirname, '../modules/uploads')));

// API Routes Mounting (Business-oriented REST, no /api/v1 prefix per requirement)
app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
app.use('/addresses', addressesRoutes);
app.use('/categories', categoriesRoutes);
app.use('/products', productsRoutes);
app.use('/products/:productId/variants', productVariantsRoutes);
app.use('/variants', productVariantsRoutes);
app.use('/rental-periods', rentalPeriodsRoutes);
app.use('/price-lists', priceListsRoutes);
app.use('/inventory', inventoryRoutes);
app.use('/cart', cartRoutes);
app.use('/quotations', quotationsRoutes);

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 Route Handler
app.use('*', (req, res, next) => {
  next(new NotFoundError(`Cannot find ${req.originalUrl} on this server`));
});

// Global Centralized Error Handling Middleware
app.use(errorHandler);

export default app;

