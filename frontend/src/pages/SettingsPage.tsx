import { useState, useEffect, FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSettings, updateSettings } from '../api/settings'
import Layout from '../components/Layout'

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const { data: settings, isLoading } = useQuery({ queryKey: ['settings'], queryFn: getSettings })

  const [prefix, setPrefix] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings?.measurementPrefix) setPrefix(settings.measurementPrefix)
  }, [settings?.measurementPrefix])

  const mut = useMutation({
    mutationFn: () => updateSettings({ measurementPrefix: prefix }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      queryClient.invalidateQueries({ queryKey: ['measurements'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaved(false)
    mut.mutate()
  }

  const preview = `${prefix.toUpperCase().replace(/[^A-Z0-9]/g, '') || '??'}-001`
  const hasChanged = prefix !== (settings?.measurementPrefix ?? '')

  return (
    <Layout title="Settings">
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Measurement Number Prefix</h3>
        <p style={styles.desc}>
          Prefix ใช้ร่วมกันทั้งระบบ เช่น <code>HV-001</code>, <code>HV-002</code>  ทุก measurement ที่เข้ามาใหม่จะใช้ prefix นี้และจะอัปเดต display ของ measurement เก่าทั้งหมดด้วย
        </p>

        {isLoading ? (
          <p style={styles.status}>Loading...</p>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.row}>
              <div style={styles.inputWrap}>
                <label style={styles.label}>Prefix (A-Z, 0-9)</label>
                <input
                  value={prefix}
                  onChange={e => { setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)); setSaved(false) }}
                  style={styles.input}
                  placeholder="HV"
                  maxLength={20}
                  required
                />
              </div>
              <div style={styles.previewWrap}>
                <span style={styles.label}>Preview</span>
                <span style={styles.preview}>{preview}</span>
              </div>
            </div>

            {mut.isError && (
              <p style={styles.error}>
                {(mut.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed to save'}
              </p>
            )}

            <div style={styles.actions}>
              <button type="submit" disabled={mut.isPending || !hasChanged} style={styles.saveBtn}>
                {mut.isPending ? 'Saving...' : 'Save'}
              </button>
              {saved && <span style={styles.savedMsg}>✓ Saved</span>}
            </div>
          </form>
        )}
      </div>
    </Layout>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '1.5rem', maxWidth: '600px' },
  cardTitle: { margin: '0 0 0.5rem', fontSize: '1rem', fontWeight: 700, color: '#444' },
  desc: { margin: '0 0 1.25rem', fontSize: '0.875rem', color: '#666', lineHeight: 1.5 },
  status: { color: '#666', fontSize: '0.9rem' },
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  row: { display: 'flex', gap: '1.5rem', alignItems: 'flex-end', flexWrap: 'wrap' },
  inputWrap: { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
  previewWrap: { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
  label: { fontSize: '0.8rem', fontWeight: 600, color: '#555' },
  input: { padding: '0.55rem 0.75rem', border: '1px solid #ddd', borderRadius: '6px', fontSize: '1rem', width: '120px', fontFamily: 'monospace' },
  preview: { fontSize: '1.25rem', fontWeight: 700, fontFamily: 'monospace', color: '#c0392b', padding: '0.4rem 0' },
  error: { color: '#c0392b', fontSize: '0.875rem', margin: 0 },
  actions: { display: 'flex', alignItems: 'center', gap: '1rem' },
  saveBtn: { padding: '0.6rem 1.5rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' },
  savedMsg: { fontSize: '0.875rem', color: '#2e7d32', fontWeight: 600 },
}
