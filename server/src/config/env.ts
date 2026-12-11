import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl:
    process.env.CLIENT_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  qrEncryptionKey: process.env.QR_ENCRYPTION_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  crossOriginCookies: process.env.CROSS_ORIGIN_COOKIES === 'true',
};

export function assertServerSecrets(): void {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  if (!env.qrEncryptionKey) {
    throw new Error('QR_ENCRYPTION_KEY environment variable is required.');
  }
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required.');
  }
}
