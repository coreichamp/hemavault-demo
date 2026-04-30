import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { getMeasurement } from '../api/measurements'
import IVChart from '../components/IVChart'
import Layout from '../components/Layout'
import { formatDateTime, formatDate } from '../utils/date'

function calcAge(dob: string): number {
  const birth = new Date(dob)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--
  return age
}

export default function MeasurementDetailPage() {
  const { id } = useParams<{ id: string }>()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['measurement', id],
    queryFn: () => getMeasurement(id!),
    enabled: !!id,
  })

  return (
    <Layout
      backTo="/"
      title={data?.measurementNo ?? 'Measurement'}
    >
      {isLoading && <p style={styles.status}>Loading...</p>}
      {isError && <p style={{ ...styles.status, color: '#c0392b' }}>Failed to load measurement.</p>}

      {data && (
        <>
          <div style={styles.meta}>
            {data.label && <p style={styles.label}>{data.label}</p>}
            <div style={styles.metaRow}>
              <span style={styles.metaItem}>
                <span style={styles.metaKey}>Recorded</span>
                {formatDateTime(data.recordedAt)}
              </span>
              <span style={styles.metaItem}>
                <span style={styles.metaKey}>Data points</span>
                {data.dataPoints.length.toLocaleString()}
              </span>
              <span style={styles.metaItem}>
                <span style={styles.metaKey}>Device ID</span>
                <code style={styles.idMono}>{data.deviceId}</code>
              </span>
            </div>
          </div>

          {data.patientHn && (
            <div style={styles.patientCard}>
              <h3 style={styles.patientTitle}>Patient Information</h3>
              <div style={styles.metaRow}>
                <span style={styles.metaItem}>
                  <span style={styles.metaKey}>HN</span>
                  <code style={styles.idMono}>{data.patientHn}</code>
                </span>
                <span style={styles.metaItem}>
                  <span style={styles.metaKey}>Name</span>
                  {data.patientFirstName} {data.patientLastName}
                </span>
                <span style={styles.metaItem}>
                  <span style={styles.metaKey}>Gender</span>
                  {data.patientGender ?? '—'}
                </span>
                {data.patientDateOfBirth && (
                  <>
                    <span style={styles.metaItem}>
                      <span style={styles.metaKey}>Date of Birth</span>
                      {formatDate(data.patientDateOfBirth + 'T00:00:00')}
                    </span>
                    <span style={styles.metaItem}>
                      <span style={styles.metaKey}>Age</span>
                      {calcAge(data.patientDateOfBirth)} yrs
                    </span>
                  </>
                )}
                <span style={styles.metaItem}>
                  <span style={styles.metaKey}>Blood Type</span>
                  <span style={styles.bloodBadge}>{data.patientBloodType ?? '—'}</span>
                </span>
              </div>
            </div>
          )}

          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>I–V Curve</h3>
            <IVChart dataPoints={data.dataPoints} />
          </div>
        </>
      )}
    </Layout>
  )
}

const styles: Record<string, React.CSSProperties> = {
  status: { color: '#666' },
  meta: { background: '#fff', borderRadius: '10px', padding: '1.5rem', marginBottom: '1.25rem', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' },
  label: { fontSize: '1rem', color: '#555', margin: '0 0 1rem' },
  metaRow: { display: 'flex', gap: '2rem', flexWrap: 'wrap' },
  metaItem: { display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.9rem', color: '#444' },
  metaKey: { fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase' },
  idMono: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.8rem', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', wordBreak: 'break-all' },
  patientCard: { background: '#fff', borderRadius: '10px', padding: '1.5rem', marginBottom: '1.25rem', boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderLeft: '4px solid #c0392b' },
  patientTitle: { margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: '#444' },
  bloodBadge: { background: '#fee2e2', color: '#c0392b', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 700 },
  chartCard: { background: '#fff', borderRadius: '10px', padding: '1.5rem', boxShadow: '0 1px 6px rgba(0,0,0,0.07)' },
  chartTitle: { margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: '#444' },
}
