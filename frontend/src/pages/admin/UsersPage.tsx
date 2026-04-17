import { useState, FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUsers, createUser, deleteUser } from '../../api/admin'
import { User } from '../../types'
import Layout from '../../components/Layout'
import ListToolbar from '../../components/ListToolbar'
import SortableTh from '../../components/SortableTh'
import { useListView } from '../../hooks/useListView'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate } from '../../utils/date'

export default function UsersPage() {
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuth()
  const [showForm, setShowForm] = useState(false)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'user' | 'admin'>('user')

  const { data: users = [], isLoading } = useQuery({ queryKey: ['admin-users'], queryFn: getUsers })

  const list = useListView<User & Record<string, unknown>>({
    data: users as (User & Record<string, unknown>)[],
    searchKeys: ['name', 'email'],
    defaultSortKey: 'createdAt',
    defaultSortDir: 'desc',
  })

  const createMut = useMutation({
    mutationFn: () => createUser({ email, name, password, role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setShowForm(false)
      setEmail(''); setName(''); setPassword(''); setRole('user')
    },
  })

  const deleteMut = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!email || !name || !password) return
    createMut.mutate()
  }

  const newBtn = (
    <button onClick={() => setShowForm(v => !v)} style={styles.newBtn}>
      {showForm ? 'Cancel' : '+ New User'}
    </button>
  )

  return (
    <Layout title="Users" actions={newBtn}>
      {showForm && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Create New User</h3>
          <form onSubmit={handleCreate} style={styles.form}>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={styles.input} required />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Name</label>
                <input value={name} onChange={e => setName(e.target.value)} style={styles.input} required />
              </div>
            </div>
            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>Password (min 8 chars)</label>
                <input type="text" value={password} onChange={e => setPassword(e.target.value)} style={styles.input} minLength={8} required />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>Role</label>
                <select value={role} onChange={e => setRole(e.target.value as 'user' | 'admin')} style={styles.input}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div style={styles.formActions}>
              <button type="submit" disabled={createMut.isPending} style={styles.submitBtn}>
                {createMut.isPending ? 'Creating...' : 'Create User'}
              </button>
              {createMut.isError && (
                <span style={styles.error}>
                  {(createMut.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to create user'}
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {isLoading && <p style={styles.status}>Loading...</p>}

      {!isLoading && users.length > 0 && (
        <>
          <ListToolbar
            search={list.search}
            onSearchChange={list.setSearch}
            placeholder="Search name, email..."
            resultCount={list.filtered.length}
            total={list.total}
            activeFilterCount={list.activeFilterCount}
            onClear={list.clearFilters}
            filters={
              <select
                value={(list.filters.role as string) ?? 'all'}
                onChange={e => list.setFilter('role', e.target.value)}
                style={styles.filterSelect}
              >
                <option value="all">All roles</option>
                <option value="admin">Admins</option>
                <option value="user">Users</option>
              </select>
            }
          />

          <div className="hv-table-wrap" style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <SortableTh label="Name" sortKey="name" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Email" sortKey="email" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Role" sortKey="role" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <SortableTh label="Created" sortKey="createdAt" currentKey={list.sortKey} currentDir={list.sortDir} onSort={list.toggleSort} />
                  <th style={styles.thPlain}></th>
                </tr>
              </thead>
              <tbody>
                {list.filtered.length === 0 ? (
                  <tr><td colSpan={5} style={styles.empty}>No users match your filters.</td></tr>
                ) : (
                  list.filtered.map((u, idx) => (
                    <tr key={u.id} style={{ ...styles.tr, ...(idx % 2 === 1 ? styles.trAlt : {}) }}>
                      <td style={styles.td}>{u.name}</td>
                      <td style={styles.td}>{u.email}</td>
                      <td style={styles.td}>
                        <span style={{ ...styles.badge, background: u.role === 'admin' ? '#fee2e2' : '#e5e7eb', color: u.role === 'admin' ? '#c0392b' : '#4b5563' }}>
                          {u.role}
                        </span>
                      </td>
                      <td style={styles.td}>{formatDate(u.createdAt)}</td>
                      <td style={styles.td}>
                        {u.id !== currentUser?.id && (
                          <button
                            onClick={() => { if (confirm(`Delete user "${u.name}"?`)) deleteMut.mutate(u.id) }}
                            style={{ ...styles.actionBtn, color: '#c0392b', borderColor: '#f5c6c6' }}
                            disabled={deleteMut.isPending}
                          >
                            Delete
                          </button>
                        )}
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
  newBtn: { padding: '0.45rem 0.95rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '7px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' },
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
  badge: { padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' },
  mono: { fontFamily: 'monospace', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' },
  actionBtn: { background: 'none', border: '1px solid #ddd', borderRadius: '5px', padding: '0.25rem 0.65rem', cursor: 'pointer', fontSize: '0.8rem', color: '#555' },
  filterSelect: { padding: '0.5rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.875rem', background: '#fff', cursor: 'pointer' },
  empty: { padding: '2rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' },
}
