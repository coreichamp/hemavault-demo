import 'dotenv/config'

// CORS origin: if CORS_ORIGIN is set → use it; otherwise reflect request origin (true).
// Same-origin deployments (Cloud Run) don't need explicit CORS configuration.
const corsOrigin: string | boolean = process.env.CORS_ORIGIN || true

export const config = {
  port: parseInt(process.env.PORT || '3000'),
  jwtSecret: process.env.JWT_SECRET || 'change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://hemavault:hemavault@localhost:5432/hemavault',
  adminEmails: (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim()).filter(Boolean),
  corsOrigin,
}
