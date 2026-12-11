import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const statCards = [
  { key: 'totalEmployees', label: 'Total employees', icon: '♙', tone: 'violet', note: 'Across your organization' },
  { key: 'presentToday', label: 'Present today', icon: '✓', tone: 'green', note: 'Checked in today' },
  { key: 'absentToday', label: 'Absent today', icon: '◷', tone: 'amber', note: 'Not marked present' },
  { key: 'pendingLeaves', label: 'Pending leaves', icon: '▤', tone: 'blue', note: 'Awaiting your review' },
]

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/stats')
      .then((response) => setStats(response.data.data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load dashboard statistics.'))
      .finally(() => setLoading(false))
  }, [])

  const firstName = user.name?.split(' ')[0] || 'there'
  return (
    <>
      <div className="page-heading-row"><div><div className="eyebrow"><span /> OVERVIEW</div><h1>Good morning, {firstName}<span className="heading-period">.</span></h1><p>Here’s what’s happening with your team today.</p></div><div className="date-chip"><span>◷</span> {new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date())}</div></div>
      {error && <div className="form-error dashboard-error" role="alert">{error}</div>}
      <div className="section-title-row"><div><h2>Team overview</h2><p>A snapshot of your organization</p></div><span className="live-label"><i /> LIVE DATA</span></div>
      <section className="stats-grid" aria-label="Team statistics">
        {statCards.map((card, index) => <article key={card.key} className={`stat-card stat-${card.tone}`} style={{ '--card-index': index }}><div className="stat-card-top"><span className="stat-icon">{card.icon}</span><span className="stat-more">···</span></div><div className="stat-value">{loading ? <span className="skeleton" /> : (stats?.[card.key] ?? '—')}</div><div className="stat-label">{card.label}</div><div className="stat-note"><span className="note-dot" />{card.note}</div></article>)}
      </section>
      <section className="welcome-card"><div className="welcome-copy"><div className="eyebrow light-eyebrow"><span /> YOUR PEOPLE, AT A GLANCE</div><h2>Build a workplace<br />where people thrive.</h2><p>Keep your team connected, supported, and ready to do their best work.</p></div><div className="welcome-art" aria-hidden="true"><div className="welcome-ring ring-a" /><div className="welcome-ring ring-b" /><div className="welcome-sun">✳</div><span className="welcome-spark spark-a">✦</span><span className="welcome-spark spark-b">✧</span><span className="welcome-dot dot-a" /><span className="welcome-dot dot-b" /></div><div className="welcome-index">HUMAN RESOURCES&nbsp; / &nbsp;2026</div></section>
    </>
  )
}
