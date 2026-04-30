import { useState, useRef, FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getPatients, createPatient, deletePatient, downloadPatientTemplate, importPatients } from '../../api/patients'
import { Patient, PatientImportResult } from '../../types'
import Layout from '../../components/Layout'
import ListToolbar from '../../components/ListToolbar'
import SortableTh from '../../components/SortableTh'
import { useListView } from '../../hooks/useListView'
import { formatDate } from '../../utils/date'

const GENDERS = ['male', 'female', 'other']
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export default function PatientsPage() {
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [showForm, setShowForm] = useState(false)
  const [importResult, setImportResult] = useState<PatientImportResult | null>(null)

  // Form fields
  const [hn, setHn] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState('')
  const [bloodType, setBloodType] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const { data: patientList = [], isLoading } = useQuery({ queryKey: ['admin-patients'], queryFn: getPatients })

  const list = useListView<Patient & Record<string, unknown>>({
    data: patientList as (Patient & Record<string, unknown>)[],
    searchKeys: ['hn', 'firstName', 'lastName', 'email', 'phone'],
    defaultSortKey: 'createdAt',
    defaultSortDir: 'desc',
  })

  const createMut = useMutation({
    mutationFn: () => createPatient({ hn, firstName, lastName, dateOfBirth: dateOfBirth || undefined, gender: gender || undefined, bloodType: bloodType || undefined, phone: phone || undefined, email: email || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] })
      setShowForm(false)
      setHn(''); setFirstName(''); setLastName(''); setDateOfBirth(''); setGender(''); setBloodType(''); setPhone(''); setEmail('')
    },
  })

  const deleteMut = useMutation({
    mutationFn: deletePatient,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-patients'] }),
  })

  const importMut = useMutation({
    mutationFn: importPatients,
    onSuccess: (result) => {
      setImportResult(result)
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] })
    },
    onError: (err: { response?: { data?: PatientImportResult } }) => {
      if (err.response?.data?.errors) {
        setImportResult(err.response.data)
      }
    },
  })

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!hn || !firstName || !lastName) return
    createMut.mutate()
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setImportResult(null)
      importMut.mutate(file)
    }
    e.target.value = ''
  }

  const headerActions = (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <button onClick={() => downloadPatientTemplate()} style={styles.outlineBtn}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.3rem' }}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Template
      </button>
      <button onClick={() => fileRef.current?.click()} disabled={importMut.isPending} style={styles.outlineBtn}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.3rem' }}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        {importMut.isPending ? 'Importing...' : 'Import Excel'}
      </button>
      <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} style={{ display: 'none' }} />
      <button onClick={() => setShowForm(v => !v)} style={styles.newBtn}>
        {showForm ? 'Cancel' : '+ New Patient'}
      </button>
    </div>
  )

  return (
    <Layout title="Patients" actions={headerActions}>
      {/* Import result banner */}
      {importResult && (
        <div style={{ ...styles.card, background: importResult.errors.length > 0 ? '#fef2f2' : '#f0fdf4', borderColor: importResult.errors.length > 0 ? '#fecaca' : '#bbf7d0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              {importResult.errors.length === 0 ? (
                <p style={{ margin: 0, fontWeight: 600, color: '#166534' }}>
                  Import successful — Created: {importResult.created}, Updated: {importResult.updated}
                </p>
              ) : (
                <>
                  <p style={{ margin: '0 0 0.5rem', fontWeight: 600, color: '#991b1b' }}>
                    Import failed — {importResult.errors.length} error(s) found
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#991b1b' }}>
                    {importResult.errors.slice(0, 10).map((err, i) => (
                      <li key={i}>Row {err.row}: {err.field} — {err.message}</li>
                    ))}
                    {importResult.errors.length > 10 && <li>...and {importResult.errors.length - 10} more</li>}
                  </ul>
                </>
              )}
            </div>
            <button onClick={() => setImportResult(null)} style={{ ...styles.actionBtn, flexShrink: 0 }}>Dismiss</button>
          </div>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Create New Patient</h3>
          <form onSubmit={handleCreate} style={styles.form}>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>HN (Hospital Number)</label>
                <input value={hn} onChange={e => setHn(e.target.value)} style={styles.input} required />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>First Name</label>
                <input value={firstName} onChange={e => setFirstName(e.target.value)} style={styles.input} required />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Last Name</label>
                <input value={lastName} onChange={e => setLastName(e.target.value)} style={styles.input} required />
              </div>
            </div>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>Date of Birth</label>
                <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} style={styles.input} />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Gender</label>
                <select value={gender} onChange={e => setGender(e.target.value)} style={styles.input}>
                  <option value="">—</option>
                  {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Blood Type</label>
                <select value={bloodType} onChange={e => setBloodType(e.target.value)} style={styles.input}>
                  <option value="">—</option>
                  {BLOOD_TYPES.map(bt => <option key={bt} value={bt}>{bt}</option>)}
                </select>
              </div>
            </div>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} style={styles.input} />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={styles.input} />
              </div>
            </div>
            <div style={styles.formActions}>
              <button type="submit" disabled={createMut.isPending} style={styles.submitBtn}>
                {createMut.isPending ? 'Creating...' : 'Create Patient'}
              </button>
              {createMut.isError && (
                <span style={styles.error}>
                  {(createMut.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to create patient'}
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {isLoading && <p style={styles.status}>Loading...</p>}

      {!isLoading && patientList.length > 0 && (
        <>
          <ListToolbar
            search={list.search}
            onSearchChange={list.setSearch}
            placeholder="Search HN, name, email, phone..."
            resultCount={list.filtered.length}
            total={list.total}
            activeFilterCount={list.activeFilterCount}
            onClear={list.clearFilters}
            filters={
              <>
                <select
                  value={(list.filters.gender as string) ?? 'all'}
                  onChange={e => list.setFilter('gender', e.target.value)}
                  style={styles.filterSelect}
                >
                  <option value="all">All genders</option>
                  {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <select
                  value={(list.filters.bloodType as string) ?? 'all'}
                  onChange={e => list.setFilter('bloodType', e.target.value)}
                  style={styles.filterSelect}
                >
                  <option value="all">All blood types</option>
                  {BLOOD_TYPES.map(bt => <option key={bt} value={bt}>{bt}</option>)}
                </select>
              </>
            }
          />

          <div className="hv-table-wrap" style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <SortableTh label="HN" sortKey="hn" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Name" sortKey="firstName" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="DOB" sortKey="dateOfBirth" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Gender" sortKey="gender" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Blood Type" sortKey="bloodType" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Phone" sortKey="phone" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Created" sortKey="createdAt" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <th style={styles.thPlain}></th>
                </tr>
              </thead>
              <tbody>
                {list.filtered.length === 0 ? (
                  <tr><td colSpan={8} style={styles.empty}>No patients match your filters.</td></tr>
                ) : (
                  list.filtered.map((p, idx) => (
                    <tr key={p.id} style={{ ...styles.tr, ...(idx % 2 === 1 ? styles.trAlt : {}) }}>
                      <td style={styles.td}><span style={styles.mono}>{p.hn}</span></td>
                      <td style={styles.td}>{p.firstName} {p.lastName}</td>
                      <td style={styles.td}>{p.dateOfBirth ? formatDate(p.dateOfBirth + 'T00:00:00') : '—'}</td>
                      <td style={styles.td}>
                        {p.gender ? (
                          <span style={styles.badge}>{p.gender}</span>
                        ) : '—'}
                      </td>
                      <td style={styles.td}>
                        {p.bloodType ? (
                          <span style={{ ...styles.badge, background: '#fee2e2', color: '#c0392b' }}>{p.bloodType}</span>
                        ) : '—'}
                      </td>
                      <td style={styles.td}>{p.phone ?? '—'}</td>
                      <td style={styles.td}>{formatDate(p.createdAt)}</td>
                      <td style={styles.td}>
                        <button
                          onClick={() => { if (confirm(`Delete patient "${p.hn} — ${p.firstName} ${p.lastName}"?`)) deleteMut.mutate(p.id) }}
                          style={{ ...styles.actionBtn, color: '#c0392b', borderColor: '#f5c6c6' }}
                          disabled={deleteMut.isPending}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!isLoading && patientList.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#9ca3af' }}>
          <p style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>No patients yet.</p>
          <p style={{ fontSize: '0.85rem' }}>Create one manually or import from an Excel file.</p>
        </div>
      )}
    </Layout>
  )
}

const styles: Record<string, React.CSSProperties> = {
  newBtn: { padding: '0.45rem 0.95rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '7px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' },
  outlineBtn: { padding: '0.45rem 0.85rem', background: '#fff', color: '#333', border: '1px solid #e5e7eb', borderRadius: '7px', fontWeight: 500, cursor: 'pointer', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center' },
  card: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '1.5rem', marginBottom: '1.25rem' },
  cardTitle: { margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: '#444' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  formRow: { display: 'flex', gap: '1rem', flexWrap: 'wrap' },
  formField: { display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '180px' },
  label: { fontSize: '0.8rem', fontWeight: 600, color: '#555' },
  input: { padding: '0.55rem 0.75rem', border: '1px solid #ddd', borderRadius: '6px', fontSize: '0.9rem' },
  formActions: { display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' },
  submitBtn: { padding: '0.55rem 1.25rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' },
  error: { color: '#c0392b', fontSize: '0.875rem' },
  status: { color: '#666', fontSize: '0.9rem' },
  tableWrap: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  thPlain: { padding: '0.65rem 1rem', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' },
  tr: { borderBottom: '1px solid #f0f0f0', background: '#ffffff' },
  trAlt: { background: '#f9fafb' },
  td: { padding: '0.75rem 1rem', fontSize: '0.875rem', color: '#333' },
  badge: { padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', background: '#e5e7eb', color: '#4b5563' },
  mono: { fontFamily: 'monospace', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' },
  actionBtn: { background: 'none', border: '1px solid #ddd', borderRadius: '5px', padding: '0.25rem 0.65rem', cursor: 'pointer', fontSize: '0.8rem', color: '#555' },
  filterSelect: { padding: '0.5rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.875rem', background: '#fff', cursor: 'pointer' },
  empty: { padding: '2rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' },
}
