import { Request, Response, NextFunction } from 'express'
import { db } from '../db/client'
import { devices } from '../db/schema'
import { and, eq } from 'drizzle-orm'
import { hashApiKey } from '../utils/crypto'

export async function requireDeviceKey(req: Request, res: Response, next: NextFunction): Promise<void> {
  const apiKey = req.headers['x-device-key'] as string | undefined
  if (!apiKey) {
    res.status(401).json({ error: 'Device key required (X-Device-Key header)' })
    return
  }

  const hash = hashApiKey(apiKey)
  const [device] = await db
    .select()
    .from(devices)
    .where(and(eq(devices.apiKeyHash, hash), eq(devices.isActive, true)))
    .limit(1)

  if (!device) {
    res.status(401).json({ error: 'Invalid or inactive device key' })
    return
  }

  req.device = { id: device.id, ownerId: device.ownerId, name: device.name }
  next()
}
