import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import apiRoutes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);

app.use('/api', apiRoutes);

// In a deployment the API also serves the built web app, so both share one
// origin and no CORS configuration is needed. Locally this block is skipped
// until `npm run build` has produced frontend/dist.
const clientDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

if (existsSync(clientDir)) {
  app.use(express.static(clientDir));

  // Client-side routes (/owner, /property/:id, …) are served by index.html.
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
