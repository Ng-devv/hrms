import { useEffect, useState } from 'react'
import api from '../api/axios'

export default function Leaves() {
  const [leaves, setLeaves] = useState([])
  const [status, setStatus] = useState('pending')
  const [remarks, setRemarks] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadLeaves(filter = status) {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/leaves', { params: filter === 'all' ? {} : { status: filter } })
      setLeaves(response.data.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load leave requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadLeaves(status) }, [status])

  async function decide(leave, nextStatus) {
    setSavingId(leave.id)
    setError('')
    setNotice('')
    try {
      await api.put(`/leaves/${leave.id}/status`, { status: nextStatus, admin_remark: remarks[leave.id] || '' })
      setNotice(`Leave request ${nextStatus}.`)
      await loadLeaves(status)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this leave request.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="data-page">
      <div className="page-heading-row"><div><div className="eyebrow"><span /> TIME AWAY</div><h1>Leave requests</h1><p>Review employee time-off requests and share a decision.</p></div><label className="filter-label">Show<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All requests</option></select></label></div>
      {error && <div className="form-error page-error" role="alert">{error}</div>}{notice && <div className="success-message" role="status">{notice}</div>}
      <section className="data-panel"><div className="panel-toolbar"><div><h2>{status === 'all' ? 'All requests' : `${status.charAt(0).toUpperCase()}${status.slice(1)} requests`}</h2><p>{leaves.length} request{leaves.length === 1 ? '' : 's'}</p></div></div>
        {loading ? <div className="state-box"><span className="spinner spinner-dark" /> Loading leave requests...</div> : leaves.length === 0 ? <div className="state-box empty-state"><span className="empty-symbol">▤</span><strong>No {status === 'all' ? '' : `${status} `}leave requests</strong><span>Requests will show here when employees submit them.</span></div> : <div className="table-scroll"><table><thead><tr><th>EMPLOYEE</th><th>LEAVE</th><th>DATES</th><th>REASON</th><th>STATUS / DECISION</th></tr></thead><tbody>{leaves.map((leave) => <tr key={leave.id}><td><div className="employee-cell"><span className="avatar table-avatar">{leave.name.charAt(0)}</span><div><strong>{leave.name}</strong><span>{leave.emp_code}</span></div></div></td><td>{leave.leave_type}</td><td>{String(leave.start_date).slice(0, 10)}<span className="date-to">to</span>{String(leave.end_date).slice(0, 10)}</td><td className="reason-cell">{leave.reason || '—'}{leave.admin_remark && <span className="remark-display">Remark: {leave.admin_remark}</span>}</td><td>{leave.status === 'pending' ? <div className="decision-cell"><input aria-label={`Remark for ${leave.name}`} value={remarks[leave.id] || ''} onChange={(event) => setRemarks({ ...remarks, [leave.id]: event.target.value })} placeholder="Optional remark" /><div className="decision-actions"><button className="mark-button mark-present" disabled={savingId === leave.id} onClick={() => decide(leave, 'approved')}>{savingId === leave.id ? 'Saving...' : 'Approve'}</button><button className="mark-button mark-absent" disabled={savingId === leave.id} onClick={() => decide(leave, 'rejected')}>Reject</button></div></div> : <span className={`status-badge ${leave.status}`}>{leave.status}</span>}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  )
}
