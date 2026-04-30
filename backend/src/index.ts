import express from 'express'
import cors from 'cors'
import swaggerUi from 'swagger-ui-express'
import path from 'path'
import { existsSync } from 'fs'
import { config } from './config'
import { runMigrations } from './db/migrate'
import { swaggerDocument } from './swagger'
import authRouter from './routes/auth'
import usersRouter from './routes/users'
import measurementsRouter from './routes/measurements'
import adminDevicesRouter from './routes/admin/devices'
import adminUsersRouter from './routes/admin/users'
import adminPatientsRouter from './routes/admin/patients'
import settingsRouter from './routes/settings'

const app = express()

app.use(cors({ origin: config.corsOrigin, credentials: true }))
app.use(express.json({ limit: '10mb' }))

// Serve static frontend assets (css/js/images) in production (Cloud Run single-container).
// Must come BEFORE API routes so the SPA navigation middleware can intercept HTML requests
// to paths that also match API routes (e.g. /admin/users).
const publicDir = path.join(__dirname, '..', 'public')
const hasFrontend = existsSync(publicDir)

if (hasFrontend) {
  app.use(express.static(publicDir, { maxAge: '1h', index: false }))

  // SPA navigation fallback: browser GETs with Accept: text/html serve index.html
  // so React Router handles the route. API clients (axios) send Accept: application/json
  // and fall through to the real API handlers below.
  app.use((req, res, next) => {
    if (
      req.method === 'GET' &&
      req.headers.accept?.startsWith('text/html') &&
      !req.path.startsWith('/docs') &&
      req.path !== '/health'
    ) {
      res.sendFile(path.join(publicDir, 'index.html'))
      return
    }
    next()
  })

  console.log(`[Server] Serving frontend from ${publicDir}`)
}

// API routes
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, { customSiteTitle: 'HemaVault API Docs' }))
app.use('/auth', authRouter)
app.use('/users', usersRouter)
app.use('/measurements', measurementsRouter)
app.use('/admin/devices', adminDevicesRouter)
app.use('/admin/users', adminUsersRouter)
app.use('/admin/patients', adminPatientsRouter)
app.use('/settings', settingsRouter)
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

// Final catch-all for non-API paths that weren't caught above (e.g. GET /xyz with no Accept header)
if (hasFrontend) {
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'))
  })
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

async function start(): Promise<void> {
  await runMigrations()
  app.listen(config.port, () => {
    console.log(`[Server] HemaVault running on port ${config.port}`)
  })
}

start().catch(err => {
  console.error('[Server] Failed to start:', err)
  process.exit(1)
})
