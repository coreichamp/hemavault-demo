import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { register } from '../api/auth'
import Logo from '../components/Logo'

export default function RegisterPage() {
  const { login: setAuth } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token, user } = await register(email, name, password)
      setAuth(token, user)
      navigate('/')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error
      setError(msg || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <Logo />
        <h2 style={styles.subtitle}>Create Account</h2>
        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Name</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            style={styles.input}
            required
            autoFocus
          />
          <label style={styles.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={styles.input}
            required
          />
          <label style={styles.label}>Password (min 8 chars)</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={styles.input}
            required
            minLength={8}
          />
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>
        <p style={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>Sign in</Link>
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
  footer: { marginTop: '1.25rem', textAlign: 'center', fontSize: '0.875rem', color: '#666' },
  link: { color: '#c0392b', textDecoration: 'none', fontWeight: 600 },
}
