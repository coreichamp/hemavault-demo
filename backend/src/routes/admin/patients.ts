import { Router, Request, Response } from 'express'
import { eq } from 'drizzle-orm'
import multer from 'multer'
import ExcelJS from 'exceljs'
import { db } from '../../db/client'
import { patients } from '../../db/schema'
import { requireAuth } from '../../middleware/auth'
import { requireAdmin } from '../../middleware/requireAdmin'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

const VALID_GENDERS = ['male', 'female', 'other']
const VALID_BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

// ── Template download ───────────────────────────────────────────────
router.get('/template', requireAuth, requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Patients')

  sheet.columns = [
    { header: 'HN', key: 'hn', width: 15 },
    { header: 'First Name', key: 'firstName', width: 20 },
    { header: 'Last Name', key: 'lastName', width: 20 },
    { header: 'Date of Birth (YYYY-MM-DD)', key: 'dateOfBirth', width: 25 },
    { header: 'Gender', key: 'gender', width: 12 },
    { header: 'Blood Type', key: 'bloodType', width: 12 },
    { header: 'Phone', key: 'phone', width: 18 },
    { header: 'Email', key: 'email', width: 25 },
    { header: 'Notes', key: 'notes', width: 30 },
  ]

  // Style header row
  const headerRow = sheet.getRow(1)
  headerRow.eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC0392B' } }
    cell.alignment = { horizontal: 'center' }
  })

  // Add data validations for Gender (column 5) and Blood Type (column 6) for rows 2-1000
  for (let row = 2; row <= 1000; row++) {
    sheet.getCell(row, 5).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"male,female,other"'],
    }
    sheet.getCell(row, 6).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"A+,A-,B+,B-,AB+,AB-,O+,O-"'],
    }
  }

  const buffer = await workbook.xlsx.writeBuffer() as unknown as Buffer
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename="patient_template.xlsx"')
  res.send(buffer)
})

// ── Excel import ────────────────────────────────────────────────────
router.post('/import', requireAuth, requireAdmin, upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' })
    return
  }

  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(req.file.buffer as unknown as ExcelJS.Buffer)
  const sheet = workbook.worksheets[0]
  if (!sheet) {
    res.status(400).json({ error: 'No worksheet found in file' })
    return
  }

  const errors: { row: number; field: string; message: string }[] = []
  const rows: {
    hn: string; firstName: string; lastName: string
    dateOfBirth: string | null; gender: string | null; bloodType: string | null
    phone: string | null; email: string | null; notes: string | null
  }[] = []

  const seenHNs = new Set<string>()

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return // skip header

    const cellVal = (col: number): string | null => {
      const v = row.getCell(col).value
      if (v == null) return null
      if (v instanceof Date) return v.toISOString().split('T')[0]
      return String(v).trim() || null
    }

    const hn = cellVal(1)
    const firstName = cellVal(2)
    const lastName = cellVal(3)
    const dateOfBirth = cellVal(4)
    const gender = cellVal(5)
    const bloodType = cellVal(6)
    const phone = cellVal(7)
    const email = cellVal(8)
    const notes = cellVal(9)

    if (!hn) errors.push({ row: rowNumber, field: 'hn', message: 'HN is required' })
    if (!firstName) errors.push({ row: rowNumber, field: 'firstName', message: 'First Name is required' })
    if (!lastName) errors.push({ row: rowNumber, field: 'lastName', message: 'Last Name is required' })
    if (gender && !VALID_GENDERS.includes(gender.toLowerCase())) {
      errors.push({ row: rowNumber, field: 'gender', message: `Invalid gender "${gender}". Must be: ${VALID_GENDERS.join(', ')}` })
    }
    if (bloodType && !VALID_BLOOD_TYPES.includes(bloodType)) {
      errors.push({ row: rowNumber, field: 'bloodType', message: `Invalid blood type "${bloodType}". Must be: ${VALID_BLOOD_TYPES.join(', ')}` })
    }
    if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      errors.push({ row: rowNumber, field: 'dateOfBirth', message: `Invalid date format "${dateOfBirth}". Use YYYY-MM-DD` })
    }
    if (hn && seenHNs.has(hn)) {
      errors.push({ row: rowNumber, field: 'hn', message: `Duplicate HN "${hn}" within file` })
    }
    if (hn) seenHNs.add(hn)

    rows.push({
      hn: hn ?? '',
      firstName: firstName ?? '',
      lastName: lastName ?? '',
      dateOfBirth,
      gender: gender ? gender.toLowerCase() : null,
      bloodType,
      phone,
      email,
      notes,
    })
  })

  if (errors.length > 0) {
    res.status(400).json({ created: 0, updated: 0, errors })
    return
  }

  let created = 0
  let updated = 0

  for (const row of rows) {
    const [existing] = await db.select({ id: patients.id }).from(patients).where(eq(patients.hn, row.hn)).limit(1)

    if (existing) {
      await db.update(patients).set({
        firstName: row.firstName,
        lastName: row.lastName,
        dateOfBirth: row.dateOfBirth,
        gender: row.gender,
        bloodType: row.bloodType,
        phone: row.phone,
        email: row.email,
        notes: row.notes,
        updatedAt: new Date(),
      }).where(eq(patients.id, existing.id))
      updated++
    } else {
      await db.insert(patients).values({
        hn: row.hn,
        firstName: row.firstName,
        lastName: row.lastName,
        dateOfBirth: row.dateOfBirth,
        gender: row.gender,
        bloodType: row.bloodType,
        phone: row.phone,
        email: row.email,
        notes: row.notes,
      })
      created++
    }
  }

  res.json({ created, updated, errors: [] })
})

// ── List all patients ───────────────────────────────────────────────
router.get('/', requireAuth, requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  const all = await db.select().from(patients).orderBy(patients.createdAt)
  res.json(all)
})

// ── Create single patient ───────────────────────────────────────────
router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { hn, firstName, lastName, dateOfBirth, gender, bloodType, phone, email, notes } = req.body

  if (!hn || !firstName || !lastName) {
    res.status(400).json({ error: 'hn, firstName, and lastName are required' })
    return
  }
  if (gender && !VALID_GENDERS.includes(gender)) {
    res.status(400).json({ error: `Invalid gender. Must be: ${VALID_GENDERS.join(', ')}` })
    return
  }
  if (bloodType && !VALID_BLOOD_TYPES.includes(bloodType)) {
    res.status(400).json({ error: `Invalid blood type. Must be: ${VALID_BLOOD_TYPES.join(', ')}` })
    return
  }

  const [existing] = await db.select({ id: patients.id }).from(patients).where(eq(patients.hn, hn)).limit(1)
  if (existing) {
    res.status(409).json({ error: `HN "${hn}" already exists` })
    return
  }

  const [created] = await db.insert(patients).values({
    hn,
    firstName,
    lastName,
    dateOfBirth: dateOfBirth || null,
    gender: gender || null,
    bloodType: bloodType || null,
    phone: phone || null,
    email: email || null,
    notes: notes || null,
  }).returning()

  res.status(201).json(created)
})

// ── Update patient ──────────────────────────────────────────────────
router.patch('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { hn, firstName, lastName, dateOfBirth, gender, bloodType, phone, email, notes } = req.body

  if (gender && !VALID_GENDERS.includes(gender)) {
    res.status(400).json({ error: `Invalid gender. Must be: ${VALID_GENDERS.join(', ')}` })
    return
  }
  if (bloodType && !VALID_BLOOD_TYPES.includes(bloodType)) {
    res.status(400).json({ error: `Invalid blood type. Must be: ${VALID_BLOOD_TYPES.join(', ')}` })
    return
  }

  if (hn) {
    const [dup] = await db.select({ id: patients.id }).from(patients).where(eq(patients.hn, hn)).limit(1)
    if (dup && dup.id !== req.params.id) {
      res.status(409).json({ error: `HN "${hn}" already exists` })
      return
    }
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() }
  if (hn !== undefined) updates.hn = hn
  if (firstName !== undefined) updates.firstName = firstName
  if (lastName !== undefined) updates.lastName = lastName
  if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth || null
  if (gender !== undefined) updates.gender = gender || null
  if (bloodType !== undefined) updates.bloodType = bloodType || null
  if (phone !== undefined) updates.phone = phone || null
  if (email !== undefined) updates.email = email || null
  if (notes !== undefined) updates.notes = notes || null

  const [updated] = await db.update(patients).set(updates).where(eq(patients.id, req.params.id)).returning()
  if (!updated) {
    res.status(404).json({ error: 'Patient not found' })
    return
  }
  res.json(updated)
})

// ── Delete patient ──────────────────────────────────────────────────
router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const [deleted] = await db.delete(patients).where(eq(patients.id, req.params.id)).returning({ id: patients.id })
  if (!deleted) {
    res.status(404).json({ error: 'Patient not found' })
    return
  }
  res.status(204).send()
})

export default router
