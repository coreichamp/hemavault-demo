import { api } from './client'
import { AppSettings } from '../types'

export async function getSettings(): Promise<AppSettings> {
  const { data } = await api.get('/settings')
  return data as AppSettings
}

export async function updateSettings(updates: { measurementPrefix: string }): Promise<AppSettings> {
  const { data } = await api.patch('/settings', updates)
  return data as AppSettings
}
