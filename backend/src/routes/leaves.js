const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const validStatuses = ['pending', 'approved', 'rejected'];

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

router.use(authenticate);

router.post('/', authorizeRoles('employee'), async (req, res) => {
  const { leave_type: leaveType, start_date: startDate, end_date: endDate, reason } = req.body || {};
  if (typeof leaveType !== 'string' || !leaveType.trim() || !validDate(startDate) || !validDate(endDate) || endDate < startDate) {
    return res.status(400).json({ success: false, message: 'Provide leave_type and valid dates; end_date cannot be before start_date' });
  }
  if (reason !== undefined && reason !== null && typeof reason !== 'string') {
    return res.status(400).json({ success: false, message: 'reason must be text' });
  }

  const [employees] = await pool.execute('SELECT id FROM employees WHERE user_id = ?', [req.user.id]);
  if (!employees.length) return res.status(404).json({ success: false, message: 'Employee record not found' });
  const [result] = await pool.execute(
    'INSERT INTO leaves (employee_id, leave_type, start_date, end_date, reason) VALUES (?, ?, ?, ?, ?)',
    [employees[0].id, leaveType.trim(), startDate, endDate, reason || null]
  );
  const [rows] = await pool.execute(
    `SELECT id, employee_id, leave_type, start_date, end_date, reason, status, admin_remark, created_at
     FROM leaves WHERE id = ?`,
    [result.insertId]
  );
  return res.status(201).json({ success: true, data: rows[0] });
});

router.get('/my', authorizeRoles('employee'), async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT l.id, l.employee_id, l.leave_type, l.start_date, l.end_date, l.reason,
            l.status, l.admin_remark, l.created_at
     FROM leaves l JOIN employees e ON e.id = l.employee_id
     WHERE e.user_id = ? ORDER BY l.created_at DESC`,
    [req.user.id]
  );
  return res.json({ success: true, data: rows });
});

router.get('/', authorizeRoles('admin'), async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'status must be pending, approved or rejected' });
  }
  const [rows] = await pool.execute(
    `SELECT l.id, l.employee_id, l.leave_type, l.start_date, l.end_date, l.reason,
            l.status, l.admin_remark, l.created_at, e.emp_code, e.name
     FROM leaves l JOIN employees e ON e.id = l.employee_id
     ${status ? 'WHERE l.status = ?' : ''}
     ORDER BY l.created_at DESC`,
    status ? [status] : []
  );
  return res.json({ success: true, data: rows });
});

router.put('/:id/status', authorizeRoles('admin'), async (req, res) => {
  if (!/^\d+$/.test(req.params.id) || Number(req.params.id) < 1) {
    return res.status(400).json({ success: false, message: 'Invalid leave id' });
  }
  const { status, admin_remark: adminRemark } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: 'status must be approved or rejected' });
  }
  if (adminRemark !== undefined && adminRemark !== null && typeof adminRemark !== 'string') {
    return res.status(400).json({ success: false, message: 'admin_remark must be text' });
  }

  const [result] = await pool.execute(
    `UPDATE leaves SET status = ?, admin_remark = ?
     WHERE id = ? AND status = 'pending'`,
    [status, adminRemark || null, req.params.id]
  );
  if (!result.affectedRows) {
    const [existing] = await pool.execute('SELECT id FROM leaves WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ success: false, message: 'Leave request not found' });
    return res.status(409).json({ success: false, message: 'Only pending leave requests can be changed' });
  }
  const [rows] = await pool.execute(
    `SELECT id, employee_id, leave_type, start_date, end_date, reason, status, admin_remark, created_at
     FROM leaves WHERE id = ?`,
    [req.params.id]
  );
  return res.json({ success: true, data: rows[0] });
});

module.exports = router;
