import { api } from './client'
import { Patient, PatientImportResult } from '../types'

export async function getPatients(): Promise<Patient[]> {
  const { data } = await api.get('/admin/patients')
  return data as Patient[]
}

export async function createPatient(payload: {
  hn: string
  firstName: string
  lastName: string
  dateOfBirth?: string
  gender?: string
  bloodType?: string
  phone?: string
  email?: string
  notes?: string
}): Promise<Patient> {
  const { data } = await api.post('/admin/patients', payload)
  return data as Patient
}

export async function updatePatient(id: string, payload: Partial<Patient>): Promise<Patient> {
  const { data } = await api.patch(`/admin/patients/${id}`, payload)
  return data as Patient
}

export async function deletePatient(id: string): Promise<void> {
  await api.delete(`/admin/patients/${id}`)
}

export async function downloadPatientTemplate(): Promise<void> {
  const response = await api.get('/admin/patients/template', { responseType: 'blob' })
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const a = document.createElement('a')
  a.href = url
  a.download = 'patient_template.xlsx'
  a.click()
  window.URL.revokeObjectURL(url)
}

export async function importPatients(file: File): Promise<PatientImportResult> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/admin/patients/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data as PatientImportResult
}
