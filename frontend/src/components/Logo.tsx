export default function Logo() {
  return (
    <span style={styles.logo}>
      <svg width="28" height="28" viewBox="0 0 32 32" style={styles.icon}>
        <path d="M16 2 C16 2, 5 16, 5 22 A11 11 0 0 0 27 22 C27 16, 16 2, 16 2 Z" fill="#c0392b"/>
        <circle cx="16" cy="19" r="3" fill="#ffffff"/>
        <rect x="14.5" y="19" width="3" height="5.5" fill="#ffffff"/>
      </svg>
      HemaVault <span style={styles.demoBadge}>DEMO</span>
    </span>
  )
}

const styles: Record<string, React.CSSProperties> = {
  logo: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.75rem',
    fontWeight: 700,
    color: '#c0392b',
  },
  icon: {
    flexShrink: 0,
  },
  demoBadge: {
    fontSize: '0.65rem',
    fontWeight: 700,
    background: '#fef3c7',
    color: '#92400e',
    border: '1px solid #fcd34d',
    borderRadius: '4px',
    padding: '2px 7px',
    verticalAlign: 'middle',
    letterSpacing: '0.05em',
  },
}
