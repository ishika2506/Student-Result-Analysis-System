import express from 'express';
import cors from 'cors';
import { config } from './core/config.js';
import v1Router from './api/v1/index.js';
import { testDbConnection } from './db/pool.js';

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin === config.corsOrigin ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.use('/api/v1', v1Router);

app.use((err, _req, res, _next) => {
  console.error('[OSRAS API Error]', err);
  res.status(500).json({ detail: err.message || 'Internal server error' });
});

async function startServer() {
  try {
    await testDbConnection();
    console.log(`[OSRAS] Connected to MySQL database "${config.db.database}" on ${config.db.host}:${config.db.port}`);
  } catch (err) {
    console.warn(`[OSRAS] Warning: Could not connect to MySQL at startup: ${err.message}`);
  }

  app.listen(config.port, () => {
    console.log(`[OSRAS] Backend API listening at http://localhost:${config.port}/api/v1`);
  });
}

startServer();
