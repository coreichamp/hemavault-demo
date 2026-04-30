import { Router, Request, Response } from 'express'
import { db } from '../db/client'
import { measurements, devices, users, appConfig, patients } from '../db/schema'
import { eq, max } from 'drizzle-orm'
import { requireAuth } from '../middleware/auth'
import { requireAdmin } from '../middleware/requireAdmin'
import { requireDeviceKey } from '../middleware/deviceAuth'

const router = Router()

// Device posts a measurement (X-Device-Key auth)
router.post('/', requireDeviceKey, async (req: Request, res: Response): Promise<void> => {
  const { data_points, recorded_at, label } = req.body

  if (!data_points || !Array.isArray(data_points) || data_points.length === 0) {
    res.status(400).json({ error: 'data_points must be a non-empty array of [I, V] pairs' })
    return
  }
  if (!recorded_at) {
    res.status(400).json({ error: 'recorded_at is required' })
    return
  }

  const ownerId = req.device!.ownerId

  // Global sequence number — shared across the whole system
  const [seqResult] = await db
    .select({ maxSeq: max(measurements.sequenceNo) })
    .from(measurements)

  const sequenceNo = (seqResult?.maxSeq ?? 0) + 1

  const [measurement] = await db.insert(measurements).values({
    userId: ownerId,
    deviceId: req.device!.id,
    sequenceNo,
    label: label ?? null,
    dataPoints: data_points,
    recordedAt: new Date(recorded_at),
  }).returning({ id: measurements.id, sequenceNo: measurements.sequenceNo, recordedAt: measurements.recordedAt, createdAt: measurements.createdAt })

  res.status(201).json(measurement)
})

// List all measurements (shared across system)
router.get('/', requireAuth, async (_req: Request, res: Response): Promise<void> => {
  const [cfg] = await db.select().from(appConfig).limit(1)

  const rows = await db
    .select({
      id: measurements.id,
      sequenceNo: measurements.sequenceNo,
      label: measurements.label,
      recordedAt: measurements.recordedAt,
      createdAt: measurements.createdAt,
      deviceId: measurements.deviceId,
      deviceName: devices.name,
      ownerId: users.id,
      ownerName: users.name,
      pointCount: measurements.dataPoints,
      patientId: measurements.patientId,
      patientHn: patients.hn,
      patientFirstName: patients.firstName,
      patientLastName: patients.lastName,
      patientGender: patients.gender,
      patientDateOfBirth: patients.dateOfBirth,
      patientBloodType: patients.bloodType,
    })
    .from(measurements)
    .leftJoin(devices, eq(measurements.deviceId, devices.id))
    .leftJoin(users, eq(measurements.userId, users.id))
    .leftJoin(patients, eq(measurements.patientId, patients.id))
    .orderBy(measurements.recordedAt)

  const prefix = cfg?.measurementPrefix ?? 'HV'
  const result = rows.map(r => ({
    ...r,
    measurementNo: `${prefix}-${String(r.sequenceNo).padStart(3, '0')}`,
    pointCount: Array.isArray(r.pointCount) ? r.pointCount.length : 0,
    dataPoints: undefined,
  }))

  res.json(result)
})

// Get single measurement
router.get('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const [cfg] = await db.select().from(appConfig).limit(1)

  const [row] = await db
    .select({
      id: measurements.id,
      userId: measurements.userId,
      deviceId: measurements.deviceId,
      patientId: measurements.patientId,
      label: measurements.label,
      sequenceNo: measurements.sequenceNo,
      dataPoints: measurements.dataPoints,
      recordedAt: measurements.recordedAt,
      createdAt: measurements.createdAt,
      patientHn: patients.hn,
      patientFirstName: patients.firstName,
      patientLastName: patients.lastName,
      patientGender: patients.gender,
      patientDateOfBirth: patients.dateOfBirth,
      patientBloodType: patients.bloodType,
    })
    .from(measurements)
    .leftJoin(patients, eq(measurements.patientId, patients.id))
    .where(eq(measurements.id, req.params.id))
    .limit(1)

  if (!row) {
    res.status(404).json({ error: 'Measurement not found' })
    return
  }

  const prefix = cfg?.measurementPrefix ?? 'HV'
  res.json({
    ...row,
    measurementNo: `${prefix}-${String(row.sequenceNo).padStart(3, '0')}`,
  })
})

// Delete a measurement (admin only — shared data)
router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const [deleted] = await db
    .delete(measurements)
    .where(eq(measurements.id, req.params.id))
    .returning({ id: measurements.id })

  if (!deleted) {
    res.status(404).json({ error: 'Measurement not found' })
    return
  }
  res.status(204).send()
})

export default router
