import { CSSProperties } from 'react'
import { SortDir } from '../hooks/useListView'

interface Props<K> {
  label: string
  sortKey: K
  currentKey: K | null
  currentDir: SortDir
  onSort: (key: K) => void
  align?: 'left' | 'right' | 'center'
  width?: string | number
}

export default function SortableTh<K>({ label, sortKey, currentKey, currentDir, onSort, align = 'left', width }: Props<K>) {
  const active = currentKey === sortKey

  const thStyle: CSSProperties = {
    ...styles.th,
    textAlign: align,
    width,
    cursor: 'pointer',
    userSelect: 'none',
  }

  return (
    <th style={thStyle} onClick={() => onSort(sortKey)}>
      <span style={styles.inner}>
        {label}
        <span style={{ ...styles.arrow, opacity: active ? 1 : 0.25 }}>
          {active && currentDir === 'desc' ? '▼' : '▲'}
        </span>
      </span>
    </th>
  )
}

const styles: Record<string, CSSProperties> = {
  th: {
    padding: '0.65rem 1rem',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #e5e7eb',
    background: '#f9fafb',
  },
  inner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  arrow: {
    fontSize: '0.6rem',
    color: '#c0392b',
  },
}
