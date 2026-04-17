import { Router, Request, Response } from 'express'
import { eq } from 'drizzle-orm'
import { db } from '../db/client'
import { appConfig } from '../db/schema'
import { requireAuth } from '../middleware/auth'
import { requireAdmin } from '../middleware/requireAdmin'

const router = Router()

router.get('/', requireAuth, async (_req: Request, res: Response): Promise<void> => {
  const [row] = await db.select().from(appConfig).limit(1)
  res.json(row ?? { measurementPrefix: 'HV' })
})

router.patch('/', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { measurementPrefix } = req.body

  if (!measurementPrefix || typeof measurementPrefix !== 'string') {
    res.status(400).json({ error: 'measurementPrefix is required' })
    return
  }

  const prefix = measurementPrefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
  if (!prefix) {
    res.status(400).json({ error: 'measurementPrefix must contain alphanumeric characters' })
    return
  }

  const [updated] = await db
    .update(appConfig)
    .set({ measurementPrefix: prefix, updatedAt: new Date() })
    .where(eq(appConfig.id, 1))
    .returning()

  res.json(updated)
})

export default router
