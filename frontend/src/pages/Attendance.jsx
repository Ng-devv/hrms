import { useEffect, useState } from 'react'
import api from '../api/axios'

function todayString() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function Attendance() {
  const [date, setDate] = useState(todayString)
  const [employees, setEmployees] = useState([])
  const [attendance, setAttendance] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadAttendance() {
    setLoading(true)
    setError('')
    try {
      const [employeeResponse, attendanceResponse] = await Promise.all([
        api.get('/employees'), api.get('/attendance', { params: { date } }),
      ])
      setEmployees(employeeResponse.data.data)
      setAttendance(Object.fromEntries(attendanceResponse.data.data.map((record) => [record.employee_id, record.status])))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load attendance.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAttendance() }, [date])

  async function markAttendance(employee, status) {
    setSavingId(employee.id)
    setError('')
    setNotice('')
    try {
      await api.post('/attendance', { employee_id: Number(employee.id), date, status })
      setAttendance((current) => ({ ...current, [employee.id]: status }))
      setNotice(`${employee.name} marked ${status} for ${date}.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save attendance.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="data-page">
      <div className="page-heading-row"><div><div className="eyebrow"><span /> DAILY RECORDS</div><h1>Attendance</h1><p>Mark and review your team’s attendance by date.</p></div><label className="date-picker-label">Attendance date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></div>
      {error && <div className="form-error page-error" role="alert">{error}</div>}{notice && <div className="success-message" role="status">{notice}</div>}
      <section className="data-panel"><div className="panel-toolbar"><div><h2>Team attendance</h2><p>{date} · {employees.length} employee{employees.length === 1 ? '' : 's'}</p></div><span className="live-label"><i /> SAVES AS YOU MARK</span></div>
        {loading ? <div className="state-box"><span className="spinner spinner-dark" /> Loading attendance...</div> : employees.length === 0 ? <div className="state-box empty-state"><span className="empty-symbol">◷</span><strong>No employees found</strong><span>Add employees before recording attendance.</span></div> : <div className="table-scroll"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>STATUS</th><th className="actions-heading">MARK ATTENDANCE</th></tr></thead><tbody>{employees.map((employee) => <tr key={employee.id}><td><div className="employee-cell"><span className="avatar table-avatar">{employee.name.charAt(0)}</span><div><strong>{employee.name}</strong><span>{employee.emp_code}</span></div></div></td><td>{employee.department}</td><td>{attendance[employee.id] ? <span className={`status-badge ${attendance[employee.id]}`}>{attendance[employee.id]}</span> : <span className="status-badge unmarked">Not marked</span>}</td><td><div className="attendance-actions"><button disabled={savingId === employee.id} className={`mark-button mark-present ${attendance[employee.id] === 'present' ? 'mark-selected' : ''}`} onClick={() => markAttendance(employee, 'present')}>{savingId === employee.id ? 'Saving...' : 'Present'}</button><button disabled={savingId === employee.id} className={`mark-button mark-absent ${attendance[employee.id] === 'absent' ? 'mark-selected' : ''}`} onClick={() => markAttendance(employee, 'absent')}>Absent</button></div></td></tr>)}</tbody></table></div>}
      </section>
    </div>
  )
}
