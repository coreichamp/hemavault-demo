import 'dotenv/config'
import bcrypt from 'bcryptjs'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { ne } from 'drizzle-orm'
import { users, devices, measurements, patients } from './db/schema'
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

const DEMO_PATIENTS = [
  { hn: '6701001', firstName: 'สมชาย', lastName: 'วงศ์สกุล', dob: '1985-03-15', gender: 'male', bloodType: 'O+', phone: '081-234-5678' },
  { hn: '6701002', firstName: 'สมหญิง', lastName: 'แสงทอง', dob: '1990-07-22', gender: 'female', bloodType: 'A+', phone: '089-876-5432' },
  { hn: '6701003', firstName: 'ประยุทธ์', lastName: 'ศรีสุข', dob: '1978-11-03', gender: 'male', bloodType: 'B+', phone: '062-111-2222' },
  { hn: '6701004', firstName: 'วิภาวี', lastName: 'เจริญผล', dob: '1995-01-28', gender: 'female', bloodType: 'AB+', phone: '091-333-4444' },
  { hn: '6701005', firstName: 'ธนกฤต', lastName: 'พิทักษ์', dob: '1982-06-10', gender: 'male', bloodType: 'O-', phone: '085-555-6666' },
  { hn: '6701006', firstName: 'พิมพ์ใจ', lastName: 'รัตนะ', dob: '1988-09-18', gender: 'female', bloodType: 'A-', phone: '095-777-8888' },
  { hn: '6701007', firstName: 'อนุชา', lastName: 'บุญมี', dob: '1972-12-25', gender: 'male', bloodType: 'B-', phone: '063-999-0000' },
  { hn: '6701008', firstName: 'กัลยา', lastName: 'สุวรรณ', dob: '1998-04-07', gender: 'female', bloodType: 'O+', phone: '082-123-4567' },
  { hn: '6701009', firstName: 'วิชัย', lastName: 'ทองดี', dob: '1965-08-14', gender: 'male', bloodType: 'A+', phone: '086-234-5678' },
  { hn: '6701010', firstName: 'นภาพร', lastName: 'มั่งมี', dob: '1993-02-20', gender: 'female', bloodType: 'B+', phone: '094-345-6789' },
  { hn: '6701011', firstName: 'สุรชัย', lastName: 'พงศ์พันธ์', dob: '1980-10-05', gender: 'male', bloodType: 'AB-', phone: '061-456-7890' },
  { hn: '6701012', firstName: 'อรุณี', lastName: 'จันทร์เพ็ญ', dob: '1975-05-30', gender: 'female', bloodType: 'O+', phone: '083-567-8901' },
  { hn: '6701013', firstName: 'ภูมิพัฒน์', lastName: 'ชัยวัฒน์', dob: '2000-03-12', gender: 'male', bloodType: 'A+', phone: '092-678-9012' },
  { hn: '6701014', firstName: 'จิราภา', lastName: 'อินทร์แก้ว', dob: '1987-07-08', gender: 'female', bloodType: 'B-', phone: '064-789-0123' },
  { hn: '6701015', firstName: 'ชาตรี', lastName: 'โพธิ์ทอง', dob: '1970-01-17', gender: 'male', bloodType: 'O-', phone: '084-890-1234' },
  { hn: '6701016', firstName: 'ปวีณา', lastName: 'ลิ้มประสิทธิ์', dob: '1992-11-23', gender: 'female', bloodType: 'AB+', phone: '096-901-2345' },
  { hn: '6701017', firstName: 'กิตติพงศ์', lastName: 'ศิริมงคล', dob: '1983-09-01', gender: 'male', bloodType: 'A-', phone: '065-012-3456' },
  { hn: '6701018', firstName: 'รัชนี', lastName: 'ปัญญาดี', dob: '1968-04-19', gender: 'female', bloodType: 'B+', phone: '087-123-4567' },
  { hn: '6701019', firstName: 'เอกชัย', lastName: 'วิไลลักษณ์', dob: '1996-06-26', gender: 'male', bloodType: 'O+', phone: '093-234-5678' },
  { hn: '6701020', firstName: 'สุกัญญา', lastName: 'แก้วมณี', dob: '1989-12-11', gender: 'female', bloodType: 'A+', phone: '066-345-6789' },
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
      console.log('🔥 --force flag detected. Wiping measurements, devices, patients, and non-admin users...')
      await db.delete(measurements)
      await db.delete(devices)
      await db.delete(patients)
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

    const createdPatients: { id: string; hn: string; name: string }[] = []
    console.log('\n🏥 Creating patients...')
    for (const p of DEMO_PATIENTS) {
      const [created] = await db.insert(patients).values({
        hn: p.hn,
        firstName: p.firstName,
        lastName: p.lastName,
        dateOfBirth: p.dob,
        gender: p.gender,
        bloodType: p.bloodType,
        phone: p.phone,
      }).returning({ id: patients.id, hn: patients.hn })
      createdPatients.push({ ...created, name: `${p.firstName} ${p.lastName}` })
      console.log(`   ✓ ${p.hn} — ${p.firstName} ${p.lastName}`)
    }

    console.log('\n📊 Creating measurements (inverted parabolic IV curves)...')
    const allRecords: { recordedAt: Date; entry: typeof measurements.$inferInsert; owner: string }[] = []

    for (const user of createdUsers) {
      const userDevices = createdDevices.filter(d => d.ownerEmail === user.email)
      const count = 8 + Math.floor(Math.random() * 5)

      for (let i = 0; i < count; i++) {
        const variant = CURVE_VARIANTS[Math.floor(Math.random() * CURVE_VARIANTS.length)]
        const device = userDevices[Math.floor(Math.random() * userDevices.length)]
        const patient = createdPatients[Math.floor(Math.random() * createdPatients.length)]
        const recordedAt = randomPastDate(30)
        allRecords.push({
          recordedAt,
          owner: user.email,
          entry: {
            userId: user.id,
            deviceId: device.id,
            patientId: patient.id,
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
    console.log(`   Users: ${createdUsers.length}   Devices: ${createdDevices.length}   Patients: ${createdPatients.length}   Measurements: ${totalMeasurements}`)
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
