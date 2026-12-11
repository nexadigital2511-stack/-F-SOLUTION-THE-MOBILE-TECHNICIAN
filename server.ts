import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { attachSession, createAdminUsersRouter, createAuthRouter, verifyCsrf } from './server/auth.ts';
import { createShopRouter } from './server/shopRoutes.ts';

const PORT = Number(process.env.PORT || 3000);
const RUNNING_UNDER_TSX =
  process.execArgv.some((arg) => arg.includes('tsx')) ||
  process.env.npm_lifecycle_event === 'dev';
const DIST_INDEX = path.resolve(process.cwd(), 'dist', 'index.html');
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' ||
  (!RUNNING_UNDER_TSX && fs.existsSync(DIST_INDEX));

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Basic security headers compatible with AI Studio preview iframe
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  // Attach authenticated session & enforce CSRF on mutating /api requests
  app.use('/api', attachSession);
  app.use('/api', verifyCsrf);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Auth, Admin User Management, and Protected Shop Routes
  app.use('/api/auth', createAuthRouter());
  app.use('/api/admin', createAdminUsersRouter());
  app.use('/api', createShopRouter());

  // Never let unknown /api/* fall through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`F Solution server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start F Solution server:', err);
  process.exit(1);
});
