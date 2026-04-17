import { useMemo, useState } from 'react'

export type SortDir = 'asc' | 'desc'

interface Options<T> {
  data: T[]
  searchKeys: (keyof T)[]
  defaultSortKey?: keyof T
  defaultSortDir?: SortDir
}

export function useListView<T extends Record<string, unknown>>({
  data,
  searchKeys,
  defaultSortKey,
  defaultSortDir = 'desc',
}: Options<T>) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<keyof T | null>(defaultSortKey ?? null)
  const [sortDir, setSortDir] = useState<SortDir>(defaultSortDir)
  const [filters, setFilters] = useState<Record<string, unknown>>({})

  function toggleSort(key: keyof T) {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  function setFilter(key: string, value: unknown) {
    setFilters(prev => {
      const next = { ...prev }
      if (value === undefined || value === null || value === '' || value === 'all') {
        delete next[key]
      } else {
        next[key] = value
      }
      return next
    })
  }

  function clearFilters() {
    setFilters({})
    setSearch('')
  }

  const filtered = useMemo(() => {
    let result = data

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(item =>
        searchKeys.some(k => String(item[k] ?? '').toLowerCase().includes(q))
      )
    }

    Object.entries(filters).forEach(([key, val]) => {
      result = result.filter(item => item[key] === val)
    })

    if (sortKey) {
      result = [...result].sort((a, b) => {
        const av = a[sortKey]
        const bv = b[sortKey]
        if (av == null && bv == null) return 0
        if (av == null) return 1
        if (bv == null) return -1
        if (av < bv) return sortDir === 'asc' ? -1 : 1
        if (av > bv) return sortDir === 'asc' ? 1 : -1
        return 0
      })
    }

    return result
  }, [data, search, sortKey, sortDir, filters, searchKeys])

  const activeFilterCount = Object.keys(filters).length + (search ? 1 : 0)

  return {
    search,
    setSearch,
    sortKey,
    sortDir,
    toggleSort,
    filters,
    setFilter,
    clearFilters,
    filtered,
    total: data.length,
    activeFilterCount,
  }
}
