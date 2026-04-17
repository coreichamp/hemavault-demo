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
}

export interface Measurement {
  id: string
  userId: string
  deviceId: string
  sequenceNo: number
  measurementNo: string
  label: string | null
  dataPoints: [number, number][] // [I, V]
  recordedAt: string
  createdAt: string
}
