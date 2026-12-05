import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 8000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? 'root',
    database: process.env.DB_NAME || 'osras',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'osras-local-dev-secret-key-2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
};
