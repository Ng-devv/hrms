import { useEffect, useState } from 'react'
import api from '../api/axios'

function localToday() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function MyAttendance() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [checkingIn, setCheckingIn] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const checkedInToday = records.some((record) => String(record.date).slice(0, 10) === localToday() && record.status === 'present')

  async function loadRecords() {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/attendance/my')
      setRecords(response.data.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your attendance.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadRecords() }, [])

  async function checkIn() {
    setCheckingIn(true)
    setError('')
    setNotice('')
    try {
      await api.post('/attendance/check-in')
      setNotice('You are checked in for today.')
      await loadRecords()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not check in.')
    } finally {
      setCheckingIn(false)
    }
  }

  return (
    <div className="data-page">
      <div className="page-heading-row"><div><div className="eyebrow"><span /> YOUR TIME</div><h1>My attendance</h1><p>Your check-in status and attendance history.</p></div><button className="primary-button page-action" disabled={checkingIn || loading || checkedInToday} onClick={checkIn}>{checkingIn ? 'Checking in...' : checkedInToday ? 'Checked in today ✓' : 'Check in for today'}</button></div>
      {error && <div className="form-error page-error" role="alert">{error}</div>}{notice && <div className="success-message" role="status">{notice}</div>}
      <section className="data-panel"><div className="panel-toolbar"><div><h2>Attendance history</h2><p>{records.length} attendance record{records.length === 1 ? '' : 's'}</p></div></div>
        {loading ? <div className="state-box"><span className="spinner spinner-dark" /> Loading your attendance...</div> : records.length === 0 ? <div className="state-box empty-state"><span className="empty-symbol">◷</span><strong>No attendance records yet</strong><span>Check in to create your first record.</span></div> : <div className="table-scroll"><table><thead><tr><th>DATE</th><th>STATUS</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td>{String(record.date).slice(0, 10)}</td><td><span className={`status-badge ${record.status}`}>{record.status}</span></td></tr>)}</tbody></table></div>}
      </section>
    </div>
  )
}
