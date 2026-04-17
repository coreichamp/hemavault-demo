import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../db/client'
import { users } from '../db/schema'
import { eq } from 'drizzle-orm'
import { config } from '../config'

const router = Router()

// Restricted registration — only ADMIN_EMAILS are allowed to self-register (for bootstrap).
// Regular users must be created by an admin via POST /admin/users.
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const { email, name, password } = req.body
  if (!email || !name || !password) {
    res.status(400).json({ error: 'email, name, and password are required' })
    return
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' })
    return
  }

  if (!config.adminEmails.includes(email)) {
    res.status(403).json({ error: 'Registration is by invitation only. Contact your administrator.' })
    return
  }

  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (existing) {
    res.status(409).json({ error: 'Email already registered' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const role = 'admin'

  const [user] = await db.insert(users).values({
    email,
    name,
    password: passwordHash,
    role,
  }).returning({ id: users.id, email: users.email, name: users.name, role: users.role })

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
  )

  res.status(201).json({ token, user })
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body
  if (!email || !password) {
    res.status(400).json({ error: 'email and password are required' })
    return
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn } as jwt.SignOptions
  )

  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  })
})

export default router
