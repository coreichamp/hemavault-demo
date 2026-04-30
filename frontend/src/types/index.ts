export interface User {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  createdAt?: string
}

export interface AppSettings {
  measurementPrefix: string
  updatedAt?: string
}

export interface Device {
  id: string
  name: string
  isActive: boolean
  createdAt: string
  ownerId: string
  ownerName?: string
  ownerEmail?: string
  apiKey?: string // returned only once on creation
}

export interface MeasurementSummary {
  id: string
  sequenceNo: number
  measurementNo: string
  label: string | null
  recordedAt: string
  createdAt: string
  deviceId: string
  deviceName: string | null
  ownerId: string | null
  ownerName: string | null
  pointCount: number
  patientId: string | null
  patientHn: string | null
  patientFirstName: string | null
  patientLastName: string | null
  patientGender: string | null
  patientDateOfBirth: string | null
  patientBloodType: string | null
}

export interface Measurement {
  id: string
  userId: string
  deviceId: string
  patientId: string | null
  sequenceNo: number
  measurementNo: string
  label: string | null
  dataPoints: [number, number][] // [I, V]
  recordedAt: string
  createdAt: string
  patientHn: string | null
  patientFirstName: string | null
  patientLastName: string | null
  patientGender: string | null
  patientDateOfBirth: string | null
  patientBloodType: string | null
}

export interface Patient {
  id: string
  hn: string
  firstName: string
  lastName: string
  dateOfBirth: string | null
  gender: string | null
  bloodType: string | null
  phone: string | null
  email: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface PatientImportResult {
  created: number
  updated: number
  errors: { row: number; field: string; message: string }[]
}
