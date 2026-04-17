import { api } from './client'
import { User } from '../types'

export async function register(email: string, name: string, password: string): Promise<{ token: string; user: User }> {
  const { data } = await api.post('/auth/register', { email, name, password })
  return data as { token: string; user: User }
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  const { data } = await api.post('/auth/login', { email, password })
  return data as { token: string; user: User }
}
