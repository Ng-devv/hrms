import { useEffect, useState } from 'react'
import api from '../api/axios'

const initialForm = { leave_type: '', start_date: '', end_date: '', reason: '' }

export default function MyLeaves() {
  const [form, setForm] = useState(initialForm)
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadLeaves() {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/leaves/my')
      setLeaves(response.data.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your leave requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadLeaves() }, [])

  async function submitLeave(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (form.end_date < form.start_date) {
      setError('End date cannot be before the start date.')
      return
    }
    setSubmitting(true)
    try {
      await api.post('/leaves', form)
      setForm(initialForm)
      setNotice('Your leave request has been submitted.')
      await loadLeaves()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit your leave request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="data-page">
      <div className="page-heading-row"><div><div className="eyebrow"><span /> TIME AWAY</div><h1>My leaves</h1><p>Request time away and follow its approval status.</p></div></div>
      {error && <div className="form-error page-error" role="alert">{error}</div>}{notice && <div className="success-message" role="status">{notice}</div>}
      <section className="data-panel leave-form-panel"><div className="panel-toolbar"><div><h2>Apply for leave</h2><p>Submit a request for your manager to review.</p></div></div><form className="leave-form" onSubmit={submitLeave}>
        <label>Leave type<input value={form.leave_type} onChange={(event) => setForm({ ...form, leave_type: event.target.value })} placeholder="Annual leave" required /></label>
        <label>Start date<input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} required /></label>
        <label>End date<input type="date" value={form.end_date} min={form.start_date || undefined} onChange={(event) => setForm({ ...form, end_date: event.target.value })} required /></label>
        <label className="form-span-two">Reason<textarea rows="3" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="Add a short note for your manager" /></label>
        <div className="form-span-two form-submit-row"><button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit request'}</button></div>
      </form></section>

      <section className="data-panel leave-history-panel"><div className="panel-toolbar"><div><h2>Leave history</h2><p>{leaves.length} request{leaves.length === 1 ? '' : 's'}</p></div></div>
        {loading ? <div className="state-box"><span className="spinner spinner-dark" /> Loading leave requests...</div> : leaves.length === 0 ? <div className="state-box empty-state"><span className="empty-symbol">▤</span><strong>No leave requests yet</strong><span>Your submitted requests will appear here.</span></div> : <div className="table-scroll"><table><thead><tr><th>TYPE</th><th>DATES</th><th>REASON</th><th>STATUS</th><th>ADMIN REMARK</th></tr></thead><tbody>{leaves.map((leave) => <tr key={leave.id}><td>{leave.leave_type}</td><td>{String(leave.start_date).slice(0, 10)} – {String(leave.end_date).slice(0, 10)}</td><td>{leave.reason || '—'}</td><td><span className={`status-badge ${leave.status}`}>{leave.status}</span></td><td>{leave.admin_remark || '—'}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  )
}
