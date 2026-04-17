import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { login } from '../api/auth'
import Logo from '../components/Logo'

export default function LoginPage() {
  const { login: setAuth } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token, user } = await login(email, password)
      setAuth(token, user)
      navigate('/')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error
      setError(msg || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <Logo />
        <h2 style={styles.subtitle}>Sign In</h2>
        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={styles.input}
            required
            autoFocus
          />
          <label style={styles.label}>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={styles.input}
            required
          />
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={styles.footer}>
          Access is by invitation only. Contact your administrator.
        </p>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', padding: '1rem' },
  card: { background: '#fff', padding: 'clamp(1.5rem, 5vw, 2.5rem)', borderRadius: '12px', boxShadow: '0 2px 16px rgba(0,0,0,0.10)', width: '100%', maxWidth: '380px' },
  subtitle: { margin: '0 0 1.5rem', fontSize: '1rem', fontWeight: 400, color: '#666' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  label: { fontSize: '0.85rem', fontWeight: 600, color: '#333', marginTop: '0.5rem' },
  input: { padding: '0.6rem 0.75rem', border: '1px solid #ddd', borderRadius: '6px', fontSize: '1rem', outline: 'none' },
  error: { color: '#c0392b', fontSize: '0.875rem', margin: '0.25rem 0' },
  button: { marginTop: '1rem', padding: '0.75rem', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer' },
  footer: { marginTop: '1.25rem', textAlign: 'center', fontSize: '0.8rem', color: '#9ca3af' },
}
