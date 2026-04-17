import { ReactNode } from 'react'

interface Props {
  search: string
  onSearchChange: (v: string) => void
  placeholder?: string
  filters?: ReactNode
  resultCount: number
  total: number
  activeFilterCount: number
  onClear: () => void
}

export default function ListToolbar({
  search,
  onSearchChange,
  placeholder = 'Search...',
  filters,
  resultCount,
  total,
  activeFilterCount,
  onClear,
}: Props) {
  return (
    <div style={styles.wrap}>
      <div className="hv-toolbar-row" style={styles.row}>
        <div style={styles.searchWrap}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={styles.searchIcon}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            placeholder={placeholder}
            style={styles.searchInput}
          />
          {search && (
            <button onClick={() => onSearchChange('')} style={styles.clearInput} aria-label="Clear search">×</button>
          )}
        </div>

        {filters && <div className="hv-toolbar-filters" style={styles.filters}>{filters}</div>}

        <div className="hv-toolbar-spacer" style={styles.spacer} />

        <div style={styles.meta}>
          <span style={styles.count}>
            {activeFilterCount > 0 ? (
              <><strong>{resultCount}</strong> of {total}</>
            ) : (
              <><strong>{total}</strong> total</>
            )}
          </span>
          {activeFilterCount > 0 && (
            <button onClick={onClear} style={styles.clearBtn}>Clear filters</button>
          )}
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrap: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '0.75rem',
    marginBottom: '1rem',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  searchWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flex: '1 1 260px',
    minWidth: '220px',
  },
  searchIcon: {
    position: 'absolute',
    left: '0.7rem',
    color: '#9ca3af',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '0.5rem 2rem 0.5rem 2.2rem',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '0.875rem',
    background: '#f9fafb',
    outline: 'none',
  },
  clearInput: {
    position: 'absolute',
    right: '0.5rem',
    background: 'none',
    border: 'none',
    fontSize: '1.25rem',
    cursor: 'pointer',
    color: '#9ca3af',
    padding: '0 0.3rem',
    lineHeight: 1,
  },
  filters: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  spacer: { flex: 1 },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.8rem',
    color: '#6b7280',
  },
  count: {},
  clearBtn: {
    background: 'none',
    border: '1px solid #e5e7eb',
    borderRadius: '6px',
    padding: '0.3rem 0.6rem',
    fontSize: '0.75rem',
    cursor: 'pointer',
    color: '#c0392b',
  },
}
