import { api } from './client'
import { Measurement, MeasurementSummary } from '../types'

export async function getMeasurements(): Promise<MeasurementSummary[]> {
  const { data } = await api.get('/measurements')
  return data as MeasurementSummary[]
}

export async function getMeasurement(id: string): Promise<Measurement> {
  const { data } = await api.get(`/measurements/${id}`)
  return data as Measurement
}

export async function deleteMeasurement(id: string): Promise<void> {
  await api.delete(`/measurements/${id}`)
}
