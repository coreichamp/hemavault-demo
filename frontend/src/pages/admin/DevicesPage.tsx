import { useState, FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDevices, registerDevice, updateDevice, deleteDevice, regenerateDeviceKey, getUsers } from '../../api/admin'
import { Device } from '../../types'
import Layout from '../../components/Layout'
import ListToolbar from '../../components/ListToolbar'
import SortableTh from '../../components/SortableTh'
import { useListView } from '../../hooks/useListView'
import { formatDate } from '../../utils/date'

export default function DevicesPage() {
  const queryClient = useQueryClient()
  const [newApiKey, setNewApiKey] = useState<{ deviceName: string; key: string } | null>(null)
  const [name, setName] = useState('')
  const [ownerId, setOwnerId] = useState('')
  const [showForm, setShowForm] = useState(false)

  const { data: devices = [], isLoading } = useQuery({ queryKey: ['admin-devices'], queryFn: getDevices })
  const { data: users = [] } = useQuery({ queryKey: ['admin-users'], queryFn: getUsers })

  const list = useListView<Device & Record<string, unknown>>({
    data: devices as (Device & Record<string, unknown>)[],
    searchKeys: ['name', 'ownerName', 'ownerEmail'],
    defaultSortKey: 'createdAt',
    defaultSortDir: 'desc',
  })

  const registerMut = useMutation({
    mutationFn: () => registerDevice(name, ownerId),
    onSuccess: (device: Device) => {
      queryClient.invalidateQueries({ queryKey: ['admin-devices'] })
      setNewApiKey({ deviceName: device.name, key: device.apiKey! })
      setName('')
      setOwnerId('')
      setShowForm(false)
    },
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateDevice(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-devices'] }),
  })

  const deleteMut = useMutation({
    mutationFn: deleteDevice,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-devices'] }),
  })

  const regenerateMut = useMutation({
    mutationFn: regenerateDeviceKey,
    onSuccess: (data) => setNewApiKey({ deviceName: data.name, key: data.apiKey }),
  })

  function handleRegister(e: FormEvent) {
    e.preventDefault()
    if (!name || !ownerId) return
    registerMut.mutate()
  }

  const newDeviceAction = (
    <button onClick={() => setShowForm(v => !v)} style={styles.newBtn}>
      {showForm ? 'Cancel' : '+ New Device'}
    </button>
  )

  return (
    <Layout title="Devices" actions={newDeviceAction}>
      {newApiKey && (
        <div style={styles.alert}>
          <strong>API Key for "{newApiKey.deviceName}"</strong>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem' }}>Save this API key — it will not be shown again:</p>
          <code style={styles.apiKeyCode}>{newApiKey.key}</code>
          <button onClick={() => setNewApiKey(null)} style={styles.dismissBtn}>Dismiss</button>
        </div>
      )}

      {showForm && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Register New Device</h3>
          <form onSubmit={handleRegister} style={styles.form}>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>Device Name</label>
                <input value={name} onChange={e => setName(e.target.value)} style={styles.input} placeholder="e.g. Lab Device 1" required />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Assign Owner</label>
                <select value={ownerId} onChange={e => setOwnerId(e.target.value)} style={styles.input} required>
                  <option value="">Select user...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={registerMut.isPending} style={styles.registerBtn}>
                {registerMut.isPending ? 'Registering...' : 'Register Device'}
              </button>
            </div>
            {registerMut.isError && (
              <p style={styles.error}>
                {(registerMut.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to register device'}
              </p>
            )}
          </form>
        </div>
      )}

      {isLoading && <p style={styles.status}>Loading...</p>}
      {!isLoading && devices.length === 0 && <p style={styles.status}>No devices registered yet.</p>}

      {devices.length > 0 && (
        <>
          <ListToolbar
            search={list.search}
            onSearchChange={list.setSearch}
            placeholder="Search by name, owner, email..."
            resultCount={list.filtered.length}
            total={list.total}
            activeFilterCount={list.activeFilterCount}
            onClear={list.clearFilters}
            filters={
              <>
                <select
                  value={list.filters.isActive === undefined ? 'all' : String(list.filters.isActive)}
                  onChange={e => {
                    const v = e.target.value
                    list.setFilter('isActive', v === 'all' ? undefined : v === 'true')
                  }}
                  style={styles.filterSelect}
                >
                  <option value="all">All statuses</option>
                  <option value="true">Active only</option>
                  <option value="false">Inactive only</option>
                </select>
                {users.length > 1 && (
                  <select
                    value={(list.filters.ownerId as string) ?? 'all'}
                    onChange={e => list.setFilter('ownerId', e.target.value)}
                    style={styles.filterSelect}
                  >
                    <option value="all">All owners</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                )}
              </>
            }
          />

          <div className="hv-table-wrap" style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <SortableTh label="Name" sortKey="name" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Owner" sortKey="ownerName" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Status" sortKey="isActive" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Registered" sortKey="createdAt" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <th style={styles.thPlain}></th>
                </tr>
              </thead>
              <tbody>
                {list.filtered.length === 0 ? (
                  <tr><td colSpan={5} style={styles.empty}>No devices match your filters.</td></tr>
                ) : (
                  list.filtered.map((d, idx) => (
                    <tr key={d.id} style={{ ...styles.tr, ...(idx % 2 === 1 ? styles.trAlt : {}) }}>
                      <td style={styles.td}>{d.name}</td>
                      <td style={styles.td}>
                        {d.ownerName ?? '—'}<br />
                        <span style={styles.muted}>{d.ownerEmail}</span>
                      </td>
                      <td style={styles.td}>
                        <span style={{ ...styles.badge, background: d.isActive ? '#e8f5e9' : '#fce4ec', color: d.isActive ? '#2e7d32' : '#c0392b' }}>
                          {d.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={styles.td}>{formatDate(d.createdAt)}</td>
                      <td style={styles.td}>
                        <button
                          onClick={() => toggleMut.mutate({ id: d.id, isActive: !d.isActive })}
                          style={styles.actionBtn}
                          disabled={toggleMut.isPending}
                        >
                          {d.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => { if (confirm(`Regenerate API key for "${d.name}"? The old key will stop working immediately.`)) regenerateMut.mutate(d.id) }}
                          style={{ ...styles.actionBtn, marginLeft: '0.5rem' }}
                          disabled={regenerateMut.isPending}
                        >
                          Regenerate Key
                        </button>
                        <button
                          onClick={() => { if (confirm(`Delete device "${d.name}"?`)) deleteMut.mutate(d.id) }}
                          style={{ ...styles.actionBtn, color: '#c0392b', borderColor: '#f5c6c6', marginLeft: '0.5rem' }}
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
    </Layout>
  )
}

const styles: Record<string, React.CSSProperties> = {
  alert: { background: '#fff3cd', border: '1px solid #ffc107', borderRadius: '8px', padding: '1.25rem', marginBottom: '1.25rem' },
  apiKeyCode: { display: 'block', background: '#fff', border: '1px solid #ddd', borderRadius: '6px', padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.9rem', marginTop: '0.5rem', wordBreak: 'break-all' },
  dismissBtn: { marginTop: '0.75rem', background: 'none', border: '1px solid #aaa', borderRadius: '5px', padding: '0.3rem 0.75rem', cursor: 'pointer', fontSize: '0.8rem' },
  card: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '1.5rem', marginBottom: '1.25rem' },
  cardTitle: { margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: '#444' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  formRow: { display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' },
  formField: { display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '180px' },
  label: { fontSize: '0.8rem', fontWeight: 600, color: '#555' },
  input: { padding: '0.55rem 0.75rem', border: '1px solid #ddd', borderRadius: '6px', fontSize: '0.9rem' },
  registerBtn: { padding: '0.55rem 1.25rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', whiteSpace: 'nowrap' },
  newBtn: { padding: '0.45rem 0.95rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '7px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' },
  error: { color: '#c0392b', fontSize: '0.875rem' },
  status: { color: '#666', fontSize: '0.9rem' },
  tableWrap: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  thPlain: { padding: '0.65rem 1rem', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' },
  tr: { borderBottom: '1px solid #f0f0f0', background: '#ffffff' },
  trAlt: { background: '#f9fafb' },
  td: { padding: '0.75rem 1rem', fontSize: '0.875rem', color: '#333' },
  muted: { fontSize: '0.75rem', color: '#999' },
  badge: { padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 },
  actionBtn: { background: 'none', border: '1px solid #ddd', borderRadius: '5px', padding: '0.25rem 0.65rem', cursor: 'pointer', fontSize: '0.8rem', color: '#555' },
  filterSelect: { padding: '0.5rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.875rem', background: '#fff', cursor: 'pointer' },
  empty: { padding: '2rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' },
}
