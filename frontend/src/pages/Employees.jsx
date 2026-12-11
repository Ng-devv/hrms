import { useEffect, useState } from 'react'
import api from '../api/axios'

const emptyForm = { email: '', password: '', name: '', phone: '', department: '', designation: '', joining_date: '', skills: '', experience_years: '0' }

export default function Employees() {
  const [employees, setEmployees] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [summaryEmployee, setSummaryEmployee] = useState(null)
  const [summary, setSummary] = useState('')
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState('')

  async function loadEmployees(query = search) {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/employees', { params: query ? { search: query } : {} })
      setEmployees(response.data.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load employees.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadEmployees('') }, [])
  useEffect(() => {
    const timer = window.setTimeout(() => loadEmployees(search), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  function openAdd() {
    setEditing(null)
    setForm(emptyForm)
    setModalError('')
    setFormOpen(true)
  }

  function openEdit(employee) {
    setEditing(employee)
    setForm({ ...emptyForm, ...employee, joining_date: String(employee.joining_date || '').slice(0, 10), experience_years: String(employee.experience_years ?? 0), password: '' })
    setModalError('')
    setFormOpen(true)
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function saveEmployee(event) {
    event.preventDefault()
    setModalError('')
    if (!form.name.trim() || !form.department.trim() || !form.designation.trim() || !form.joining_date) {
      setModalError('Name, department, designation and joining date are required.')
      return
    }
    if (!editing && (!form.email.trim() || form.password.length < 6)) {
      setModalError('Enter a valid email and a password with at least 6 characters.')
      return
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setModalError('Enter a valid email address.')
      return
    }
    const experience = Number(form.experience_years)
    if (!Number.isInteger(experience) || experience < 0) {
      setModalError('Experience must be a non-negative whole number.')
      return
    }

    const payload = {
      email: form.email.trim(), name: form.name.trim(), phone: form.phone.trim(),
      department: form.department.trim(), designation: form.designation.trim(), joining_date: form.joining_date,
      skills: form.skills.trim(), experience_years: experience,
    }
    if (!editing) payload.password = form.password

    setSaving(true)
    try {
      if (editing) await api.put(`/employees/${editing.id}`, payload)
      else await api.post('/employees', payload)
      setFormOpen(false)
      await loadEmployees()
    } catch (requestError) {
      setModalError(requestError.response?.data?.message || 'Could not save this employee.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteEmployee(employee) {
    if (!window.confirm(`Delete ${employee.name} and their login? This cannot be undone.`)) return
    setError('')
    try {
      await api.delete(`/employees/${employee.id}`)
      await loadEmployees()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this employee.')
    }
  }

  async function generateSummary(employee) {
    setSummaryEmployee(employee)
    setSummary('')
    setSummaryError('')
    setSummaryLoading(true)
    try {
      const response = await api.post(`/ai/employee-summary/${employee.id}`)
      setSummary(response.data.data.summary)
    } catch (requestError) {
      setSummaryError(requestError.response?.data?.message || 'Could not generate an employee summary.')
    } finally {
      setSummaryLoading(false)
    }
  }

  return (
    <div className="data-page">
      <div className="page-heading-row"><div><div className="eyebrow"><span /> PEOPLE DIRECTORY</div><h1>Employees</h1><p>Manage your team profiles and employee access.</p></div><button className="primary-button page-action" onClick={openAdd}><span>＋</span> Add employee</button></div>
      {error && <div className="form-error page-error" role="alert">{error}</div>}
      <section className="data-panel">
        <div className="panel-toolbar"><div><h2>All employees</h2><p>{employees.length} team member{employees.length === 1 ? '' : 's'}</p></div><label className="search-box"><span>⌕</span><input aria-label="Search employees" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people..." /></label></div>
        {loading ? <div className="state-box"><span className="spinner spinner-dark" /> Loading employees...</div> : employees.length === 0 ? <div className="state-box empty-state"><span className="empty-symbol">♙</span><strong>{search ? 'No matching employees' : 'No employees yet'}</strong><span>{search ? 'Try another name, email or department.' : 'Add an employee to get your directory started.'}</span>{!search && <button className="text-button" onClick={openAdd}>Add your first employee</button>}</div> : (
          <div className="table-scroll"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>DESIGNATION</th><th>JOINED</th><th>EXPERIENCE</th><th className="actions-heading">ACTIONS</th></tr></thead><tbody>
            {employees.map((employee) => <tr key={employee.id}><td><div className="employee-cell"><span className="avatar table-avatar">{employee.name.charAt(0)}</span><div><strong>{employee.name}</strong><span>{employee.email} · {employee.emp_code}</span></div></div></td><td>{employee.department}</td><td>{employee.designation}</td><td>{String(employee.joining_date).slice(0, 10)}</td><td>{employee.experience_years} yrs</td><td><div className="row-actions"><button className="small-action ai-action" onClick={() => generateSummary(employee)}>AI summary</button><button className="small-action" onClick={() => openEdit(employee)}>Edit</button><button className="small-action danger-action" onClick={() => deleteEmployee(employee)}>Delete</button></div></td></tr>)}
          </tbody></table></div>
        )}
      </section>

      {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="modal-card employee-modal" role="dialog" aria-modal="true" aria-labelledby="employee-modal-title"><div className="modal-heading"><div><div className="eyebrow"><span /> EMPLOYEE PROFILE</div><h2 id="employee-modal-title">{editing ? 'Edit employee' : 'Add employee'}</h2></div><button className="modal-close" aria-label="Close" onClick={() => setFormOpen(false)}>×</button></div><form className="employee-form" onSubmit={saveEmployee}>
        <label>Email<input type="email" name="email" required value={form.email} onChange={updateField} /></label>
        {!editing && <label>Initial password<input type="password" name="password" minLength="6" required value={form.password} onChange={updateField} /></label>}
        <label>Full name<input name="name" required value={form.name} onChange={updateField} /></label>
        <label>Phone<input name="phone" value={form.phone || ''} onChange={updateField} /></label>
        <label>Department<input name="department" required value={form.department || ''} onChange={updateField} /></label>
        <label>Designation<input name="designation" required value={form.designation || ''} onChange={updateField} /></label>
        <label>Joining date<input type="date" name="joining_date" required value={form.joining_date || ''} onChange={updateField} /></label>
        <label>Experience (years)<input type="number" name="experience_years" min="0" step="1" value={form.experience_years} onChange={updateField} /></label>
        <label className="form-span-two">Skills<input name="skills" value={form.skills || ''} onChange={updateField} placeholder="Separate skills with commas" /></label>
        {modalError && <div className="form-error form-span-two" role="alert">{modalError}</div>}
        <div className="modal-actions form-span-two"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create employee'}</button></div>
      </form></section></div>}

      {summaryEmployee && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !summaryLoading) setSummaryEmployee(null) }}><section className="modal-card summary-modal" role="dialog" aria-modal="true" aria-labelledby="summary-title"><div className="modal-heading"><div><div className="eyebrow"><span /> AI PROFILE SUMMARY</div><h2 id="summary-title">{summaryEmployee.name}</h2></div><button className="modal-close" aria-label="Close" onClick={() => setSummaryEmployee(null)}>×</button></div><p className="summary-meta">{summaryEmployee.designation} · {summaryEmployee.department}</p>{summaryLoading ? <div className="state-box"><span className="spinner spinner-dark" /> Preparing a professional summary...</div> : summaryError ? <div className="form-error" role="alert">{summaryError}</div> : <div className="summary-copy">{summary}</div>}<div className="modal-actions"><button className="secondary-button" onClick={() => setSummaryEmployee(null)}>Close</button></div></section></div>}
    </div>
  )
}
