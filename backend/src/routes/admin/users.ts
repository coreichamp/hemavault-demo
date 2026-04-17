import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db } from '../../db/client'
import { users } from '../../db/schema'
import { requireAuth } from '../../middleware/auth'
import { requireAdmin } from '../../middleware/requireAdmin'

const router = Router()

router.get('/', requireAuth, requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  const allUsers = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(users.createdAt)

  res.json(allUsers)
})

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { email, name, password, role } = req.body

  if (!email || !name || !password) {
    res.status(400).json({ error: 'email, name, and password are required' })
    return
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' })
    return
  }
  if (role && role !== 'user' && role !== 'admin') {
    res.status(400).json({ error: 'role must be "user" or "admin"' })
    return
  }

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
  if (existing) {
    res.status(409).json({ error: 'Email already registered' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const [created] = await db.insert(users).values({
    email,
    name,
    password: passwordHash,
    role: role ?? 'user',
  }).returning({
    id: users.id,
    email: users.email,
    name: users.name,
    role: users.role,
    createdAt: users.createdAt,
  })

  res.status(201).json(created)
})

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: 'Cannot delete yourself' })
    return
  }

  const [deleted] = await db.delete(users).where(eq(users.id, req.params.id)).returning({ id: users.id })
  if (!deleted) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.status(204).send()
})

export default router
