import { api } from './client'
import { Device, User } from '../types'

export async function getDevices(): Promise<Device[]> {
  const { data } = await api.get('/admin/devices')
  return data as Device[]
}

export async function registerDevice(name: string, ownerId: string): Promise<Device> {
  const { data } = await api.post('/admin/devices', { name, ownerId })
  return data as Device
}

export async function updateDevice(id: string, updates: Partial<{ name: string; ownerId: string; isActive: boolean }>): Promise<Device> {
  const { data } = await api.patch(`/admin/devices/${id}`, updates)
  return data as Device
}

export async function regenerateDeviceKey(id: string): Promise<{ id: string; name: string; apiKey: string }> {
  const { data } = await api.post(`/admin/devices/${id}/regenerate-key`)
  return data as { id: string; name: string; apiKey: string }
}

export async function deleteDevice(id: string): Promise<void> {
  await api.delete(`/admin/devices/${id}`)
}

export async function getUsers(): Promise<User[]> {
  const { data } = await api.get('/admin/users')
  return data as User[]
}

export async function createUser(payload: {
  email: string
  name: string
  password: string
  role?: 'user' | 'admin'
}): Promise<User> {
  const { data } = await api.post('/admin/users', payload)
  return data as User
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/admin/users/${id}`)
}
