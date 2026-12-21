import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * Security Headers & Body parser middleware (OWASP A05)
 */
import { securityHeaders } from './server/middlewares/security.middleware';

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

/**
 * CORS headers cho API (hỗ trợ danh sách origin hợp lệ qua CORS_ORIGIN)
 */
const ALLOWED_ORIGINS = (process.env['CORS_ORIGIN'] || 'http://localhost:4200,http://localhost:4000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin');
  } else if (!origin) {
    res.header('Access-Control-Allow-Origin', ALLOWED_ORIGINS[0] || 'http://localhost:4200');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-App-Version');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

/**
 * REST API v1 Endpoints & Database Connection
 */
import { connectDatabase } from './server/config/database';
import { apiV1Router } from './server/routes';
import { errorHandler } from './server/middlewares/error.middleware';

connectDatabase().catch((err) => {
  console.warn('⚠️ [Server] Chạy không có kết nối MongoDB ban đầu:', err.message);
});

app.use('/api/v1', apiV1Router);
app.use('/api', apiV1Router); // Alias thuận tiện

/**
 * Serve uploaded & localized images directly from public/images (hỗ trợ ảnh upload runtime)
 */
const publicImagesFolder = join(process.cwd(), 'public', 'images');
app.use(
  '/images',
  express.static(publicImagesFolder, {
    maxAge: '7d',
    index: false,
    redirect: false,
  }),
);

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Global API Error Handler
 */
app.use(errorHandler);


/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
