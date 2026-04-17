import 'dotenv/config'
import bcrypt from 'bcryptjs'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { ne } from 'drizzle-orm'
import { users, devices, measurements } from './db/schema'
import * as schema from './db/schema'
import { generateApiKey, hashApiKey } from './utils/crypto'
import { config } from './config'

const force = process.argv.includes('--force')

// ── Inverted Parabolic IV Curve Generator ───────────────────────────────────
// กราฟหัวคว่ำ — I สูงสุดที่ vertex (กลาง) ลดลงสองข้างจนถึง base
// I = a * (V - V0)^2 + peak,  a < 0 เพื่อให้หัวคว่ำ

interface ParabolaOpts {
  label: string
  vRange: [number, number]
  peak: number           // ค่า I สูงสุดตรงยอด
  base: number           // ค่า I ขั้นต่ำที่ขอบ (ฐาน)
  vertexX?: number       // default: กลาง vRange
  points?: number
  noise?: number
}

function invertedParabolicCurve(opts: ParabolaOpts): [number, number][] {
  const {
    vRange,
    vertexX = (vRange[0] + vRange[1]) / 2,
    peak,
    base,
    points = 140,
    noise = 0.025,
  } = opts

  const maxDist = Math.max(vertexX - vRange[0], vRange[1] - vertexX)
  const a = (base - peak) / (maxDist * maxDist) // negative → หัวคว่ำ

  const result: [number, number][] = []
  for (let i = 0; i < points; i++) {
    const v = vRange[0] + (vRange[1] - vRange[0]) * (i / (points - 1))
    const ideal = a * Math.pow(v - vertexX, 2) + peak
    const I = ideal * (1 + (Math.random() - 0.5) * noise)
    result.push([parseFloat(I.toExponential(4)), parseFloat(v.toFixed(5))])
  }
  return result
}

const CURVE_VARIANTS: ParabolaOpts[] = [
  { label: 'Inverted Parabola A', vRange: [0, 1.0],    peak: 1.2e-3, base: 5e-5 },
  { label: 'Inverted Parabola B', vRange: [-0.2, 0.8], peak: 2.5e-3, base: 8e-5,  vertexX: 0.3 },
  { label: 'Inverted Parabola C', vRange: [0.1, 1.1],  peak: 8.0e-4, base: 3e-5,  vertexX: 0.6 },
  { label: 'Inverted Parabola D', vRange: [-0.5, 0.5], peak: 3.0e-3, base: 1e-4,  vertexX: 0.0 },
  { label: 'Inverted Parabola E', vRange: [0, 0.9],    peak: 1.8e-3, base: 6e-5,  vertexX: 0.4 },
  { label: 'Inverted Parabola F', vRange: [0.2, 1.2],  peak: 2.0e-3, base: 9e-5,  vertexX: 0.7 },
]

// ── Users ────────────────────────────────────────────────────────────────────
// Admin ไม่ seed — bootstrap ผ่าน ADMIN_EMAILS + /register

const USERS = [
  { email: 'alice@lab.demo',    name: 'Alice (Researcher)',  password: 'password' },
  { email: 'bob@clinic.demo',   name: 'Bob (Technician)',    password: 'password' },
  { email: 'charlie@test.demo', name: 'Charlie (QA)',        password: 'password' },
]

const DEVICES_PER_USER = [
  { suffix: 'Bench Unit A' },
  { suffix: 'Portable Scanner' },
]

function randomPastDate(daysBack: number): Date {
  const now = Date.now()
  const offset = Math.random() * daysBack * 86400 * 1000
  return new Date(now - offset)
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 HemaVault seed script\n')

  const client = postgres(config.databaseUrl, { max: 1 })
  const db = drizzle(client, { schema })

  try {
    const existingNonAdmin = await db.select({ id: users.id, role: users.role }).from(users)
    const hasNonAdmin = existingNonAdmin.some(u => u.role !== 'admin')

    if (hasNonAdmin && !force) {
      console.error('⚠️  Database already has non-admin users.')
      console.error('    Re-run with --force to wipe and re-seed.')
      console.error('    Example: npm run seed:force\n')
      process.exit(1)
    }

    if (force) {
      console.log('🔥 --force flag detected. Wiping measurements, devices, and non-admin users...')
      await db.delete(measurements)
      await db.delete(devices)
      // keep admins to preserve bootstrap identity
      await db.delete(users).where(ne(users.role, 'admin'))
      console.log('   Done.\n')
    }

    const createdUsers: { id: string; email: string; name: string; password: string }[] = []

    console.log('👤 Creating users...')
    for (const u of USERS) {
      const passwordHash = await bcrypt.hash(u.password, 12)
      const [created] = await db.insert(users).values({
        email: u.email,
        name: u.name,
        password: passwordHash,
        role: 'user',
      }).returning({ id: users.id, email: users.email, name: users.name })
      createdUsers.push({ ...created, password: u.password })
      console.log(`   ✓ ${created.email}`)
    }

    const createdDevices: { id: string; name: string; ownerEmail: string; apiKey: string }[] = []
    console.log('\n🔌 Creating devices + API keys...')
    for (const user of createdUsers) {
      for (const d of DEVICES_PER_USER) {
        const apiKey = generateApiKey()
        const apiKeyHash = hashApiKey(apiKey)
        const name = `${user.name.split(' ')[0]}'s ${d.suffix}`
        const [created] = await db.insert(devices).values({
          name,
          apiKeyHash,
          ownerId: user.id,
          createdBy: user.id, // no admin in seed — self-created
          isActive: true,
        }).returning({ id: devices.id, name: devices.name })
        createdDevices.push({ id: created.id, name: created.name, ownerEmail: user.email, apiKey })
        console.log(`   ✓ ${created.name}`)
      }
    }

    console.log('\n📊 Creating measurements (inverted parabolic IV curves)...')
    const allRecords: { recordedAt: Date; entry: typeof measurements.$inferInsert; owner: string }[] = []

    for (const user of createdUsers) {
      const userDevices = createdDevices.filter(d => d.ownerEmail === user.email)
      const count = 8 + Math.floor(Math.random() * 5)

      for (let i = 0; i < count; i++) {
        const variant = CURVE_VARIANTS[Math.floor(Math.random() * CURVE_VARIANTS.length)]
        const device = userDevices[Math.floor(Math.random() * userDevices.length)]
        const recordedAt = randomPastDate(30)
        allRecords.push({
          recordedAt,
          owner: user.email,
          entry: {
            userId: user.id,
            deviceId: device.id,
            sequenceNo: 0,
            label: variant.label,
            dataPoints: invertedParabolicCurve(variant),
            recordedAt,
          },
        })
      }
    }

    // Global chronological sequence — all users share the same numbering
    allRecords.sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime())
    allRecords.forEach((r, idx) => { r.entry.sequenceNo = idx + 1 })

    if (allRecords.length > 0) {
      await db.insert(measurements).values(allRecords.map(r => r.entry))
    }

    const perUser = new Map<string, number>()
    allRecords.forEach(r => perUser.set(r.owner, (perUser.get(r.owner) ?? 0) + 1))
    perUser.forEach((count, email) => console.log(`   ✓ ${email}: ${count} measurements`))
    const totalMeasurements = allRecords.length

    console.log('\n✅ Seeding complete!')
    console.log('━'.repeat(62))
    console.log(`   Users: ${createdUsers.length}   Devices: ${createdDevices.length}   Measurements: ${totalMeasurements}`)
    console.log('━'.repeat(62))
    console.log('\n🔑 Login credentials:')
    createdUsers.forEach(u => {
      console.log(`   user  ${u.email.padEnd(28)} / ${u.password}`)
    })
    console.log('   (Admin: bootstrap via ADMIN_EMAILS in .env + /register)')

    console.log('\n🔌 Device API keys (X-Device-Key header):')
    createdDevices.forEach(d => {
      console.log(`   ${d.name.padEnd(40)}`)
      console.log(`      owner:  ${d.ownerEmail}`)
      console.log(`      key:    ${d.apiKey}`)
    })
    console.log('\n🌐 Web UI: http://localhost:5174')
    console.log('📖 API Docs: http://localhost:3000/docs\n')
  } catch (err) {
    console.error('\n❌ Seed failed:', err)
    process.exitCode = 1
  } finally {
    await client.end()
  }
}

main()
