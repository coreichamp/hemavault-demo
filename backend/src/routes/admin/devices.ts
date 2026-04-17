import { Router, Request, Response } from 'express'
import { db } from '../../db/client'
import { devices, users } from '../../db/schema'
import { eq } from 'drizzle-orm'
import { requireAuth } from '../../middleware/auth'
import { requireAdmin } from '../../middleware/requireAdmin'
import { generateApiKey, hashApiKey } from '../../utils/crypto'

const router = Router()

router.get('/', requireAuth, requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  const rows = await db
    .select({
      id: devices.id,
      name: devices.name,
      isActive: devices.isActive,
      createdAt: devices.createdAt,
      ownerId: devices.ownerId,
      ownerName: users.name,
      ownerEmail: users.email,
    })
    .from(devices)
    .leftJoin(users, eq(devices.ownerId, users.id))
    .orderBy(devices.createdAt)

  res.json(rows)
})

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { name, ownerId } = req.body
  if (!name || !ownerId) {
    res.status(400).json({ error: 'name and ownerId are required' })
    return
  }

  const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.id, ownerId)).limit(1)
  if (!owner) {
    res.status(404).json({ error: 'Owner user not found' })
    return
  }

  const apiKey = generateApiKey()
  const apiKeyHash = hashApiKey(apiKey)

  const [device] = await db.insert(devices).values({
    name,
    apiKeyHash,
    ownerId,
    createdBy: req.user!.id,
  }).returning({ id: devices.id, name: devices.name, isActive: devices.isActive, createdAt: devices.createdAt, ownerId: devices.ownerId })

  // api_key returned only once — not stored in plaintext
  res.status(201).json({ ...device, apiKey })
})

router.patch('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { name, ownerId, isActive } = req.body
  const updates: Partial<typeof devices.$inferInsert> = {}

  if (name !== undefined) updates.name = name
  if (ownerId !== undefined) updates.ownerId = ownerId
  if (isActive !== undefined) updates.isActive = isActive

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'No fields to update' })
    return
  }

  const [updated] = await db
    .update(devices)
    .set(updates)
    .where(eq(devices.id, req.params.id))
    .returning({ id: devices.id, name: devices.name, isActive: devices.isActive, ownerId: devices.ownerId })

  if (!updated) {
    res.status(404).json({ error: 'Device not found' })
    return
  }

  res.json(updated)
})

router.post('/:id/regenerate-key', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const apiKey = generateApiKey()
  const apiKeyHash = hashApiKey(apiKey)

  const [updated] = await db
    .update(devices)
    .set({ apiKeyHash })
    .where(eq(devices.id, req.params.id))
    .returning({ id: devices.id, name: devices.name })

  if (!updated) {
    res.status(404).json({ error: 'Device not found' })
    return
  }

  res.json({ ...updated, apiKey })
})

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const [deleted] = await db
    .delete(devices)
    .where(eq(devices.id, req.params.id))
    .returning({ id: devices.id })

  if (!deleted) {
    res.status(404).json({ error: 'Device not found' })
    return
  }

  res.status(204).send()
})

export default router
