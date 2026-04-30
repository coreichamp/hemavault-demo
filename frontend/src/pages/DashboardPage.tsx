import { useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getMeasurements, deleteMeasurement } from '../api/measurements'
import Layout from '../components/Layout'
import ListToolbar from '../components/ListToolbar'
import SortableTh from '../components/SortableTh'
import { useListView } from '../hooks/useListView'
import { useAuth } from '../contexts/AuthContext'
import { MeasurementSummary } from '../types'
import { formatDateTime } from '../utils/date'

export default function DashboardPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const { data: measurements = [], isLoading, isError } = useQuery({
    queryKey: ['measurements'],
    queryFn: getMeasurements,
  })

  const deleteMut = useMutation({
    mutationFn: deleteMeasurement,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['measurements'] }),
  })

  const list = useListView<MeasurementSummary & Record<string, unknown>>({
    data: measurements as (MeasurementSummary & Record<string, unknown>)[],
    searchKeys: ['measurementNo', 'label', 'deviceName', 'ownerName', 'patientHn', 'patientFirstName', 'patientLastName'],
    defaultSortKey: 'sequenceNo',
    defaultSortDir: 'desc',
  })

  const devices = useMemo(() => {
    const map = new Map<string, string>()
    measurements.forEach(m => m.deviceId && map.set(m.deviceId, m.deviceName ?? m.deviceId.slice(0, 8)))
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [measurements])

  const owners = useMemo(() => {
    const map = new Map<string, string>()
    measurements.forEach(m => m.ownerId && map.set(m.ownerId, m.ownerName ?? '—'))
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [measurements])

  function handleDelete(id: string) {
    if (confirm('Delete this measurement?')) deleteMut.mutate(id)
  }

  return (
    <Layout title="Measurements">
      {isLoading && <p style={styles.status}>Loading...</p>}
      {isError && <p style={{ ...styles.status, color: '#c0392b' }}>Failed to load measurements.</p>}

      {!isLoading && measurements.length === 0 && (
        <p style={styles.status}>No measurements yet. Connect a device to start recording.</p>
      )}

      {measurements.length > 0 && (
        <>
          <ListToolbar
            search={list.search}
            onSearchChange={list.setSearch}
            placeholder="Search by number, label, device..."
            resultCount={list.filtered.length}
            total={list.total}
            activeFilterCount={list.activeFilterCount}
            onClear={list.clearFilters}
            filters={
              <>
                {owners.length > 1 && (
                  <select
                    value={(list.filters.ownerId as string) ?? 'all'}
                    onChange={e => list.setFilter('ownerId', e.target.value)}
                    style={styles.filterSelect}
                  >
                    <option value="all">All owners</option>
                    {owners.map(o => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                )}
                {devices.length > 1 && (
                  <select
                    value={(list.filters.deviceId as string) ?? 'all'}
                    onChange={e => list.setFilter('deviceId', e.target.value)}
                    style={styles.filterSelect}
                  >
                    <option value="all">All devices</option>
                    {devices.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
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
                  <SortableTh label="No." sortKey="sequenceNo" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Date / Time" sortKey="recordedAt" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Patient" sortKey="patientHn" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Owner" sortKey="ownerName" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Device" sortKey="deviceName" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Label" sortKey="label" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Points" sortKey="pointCount" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} align="right" />
                  {isAdmin && <th style={styles.thPlain}></th>}
                </tr>
              </thead>
              <tbody>
                {list.filtered.length === 0 ? (
                  <tr><td colSpan={isAdmin ? 8 : 7} style={styles.empty}>No measurements match your filters.</td></tr>
                ) : (
                  list.filtered.map((m, idx) => (
                    <tr
                      key={m.id}
                      style={{ ...styles.tr, ...(idx % 2 === 1 ? styles.trAlt : {}) }}
                      onClick={() => navigate(`/measurements/${m.id}`)}
                      onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2' }}
                      onMouseLeave={e => { e.currentTarget.style.background = idx % 2 === 1 ? '#f9fafb' : '#ffffff' }}
                    >
                      <td style={styles.td}><span style={styles.measurementNo}>{m.measurementNo}</span></td>
                      <td style={styles.td}>{formatDateTime(m.recordedAt)}</td>
                      <td style={styles.td}>
                        {m.patientHn ? (
                          <span title={`${m.patientFirstName} ${m.patientLastName}`}>
                            <span style={styles.patientHn}>{m.patientHn}</span>
                            <span style={styles.patientName}> {m.patientFirstName} {m.patientLastName}</span>
                          </span>
                        ) : <span style={styles.muted}>—</span>}
                      </td>
                      <td style={styles.td}>{m.ownerName ?? <span style={styles.muted}>—</span>}</td>
                      <td style={styles.td}>{m.deviceName ?? m.deviceId.slice(0, 8)}</td>
                      <td style={styles.td}>{m.label ?? <span style={styles.muted}>—</span>}</td>
                      <td style={{ ...styles.td, textAlign: 'right' }}>{m.pointCount.toLocaleString()}</td>
                      {isAdmin && (
                        <td style={styles.td} onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => handleDelete(m.id)}
                            style={styles.deleteBtn}
                            disabled={deleteMut.isPending}
                          >
                            Delete
                          </button>
                        </td>
                      )}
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
  status: { color: '#666', fontSize: '0.95rem' },
  tableWrap: { overflowX: 'auto', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  thPlain: { padding: '0.65rem 1rem', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' },
  tr: { borderBottom: '1px solid #f0f0f0', background: '#ffffff', cursor: 'pointer', transition: 'background 0.1s' },
  trAlt: { background: '#f9fafb' },
  td: { padding: '0.75rem 1rem', fontSize: '0.9rem', color: '#333' },
  muted: { color: '#aaa' },
  measurementNo: { fontFamily: 'monospace', fontWeight: 700, color: '#555', fontSize: '0.85rem' },
  patientHn: { fontFamily: 'monospace', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 },
  patientName: { fontSize: '0.8rem', color: '#666', marginLeft: '0.25rem' },
  deleteBtn: { background: 'none', border: '1px solid #f5c6c6', color: '#c0392b', borderRadius: '5px', padding: '0.25rem 0.65rem', cursor: 'pointer', fontSize: '0.8rem' },
  filterSelect: { padding: '0.5rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.875rem', background: '#fff', cursor: 'pointer' },
  empty: { padding: '2rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' },
}
