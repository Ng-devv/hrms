const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

router.use(authenticate);

router.post('/check-in', authorizeRoles('employee'), async (req, res) => {
  const [employees] = await pool.execute('SELECT id FROM employees WHERE user_id = ?', [req.user.id]);
  if (!employees.length) return res.status(404).json({ success: false, message: 'Employee record not found' });

  try {
    const [result] = await pool.execute(
      "INSERT INTO attendance (employee_id, `date`, status) VALUES (?, CURDATE(), 'present')",
      [employees[0].id]
    );
    const [rows] = await pool.execute('SELECT id, employee_id, `date`, status FROM attendance WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'You have already checked in today' });
    }
    throw error;
  }
});

router.get('/my', authorizeRoles('employee'), async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT a.id, a.employee_id, a.date, a.status
     FROM attendance a JOIN employees e ON e.id = a.employee_id
     WHERE e.user_id = ? ORDER BY a.date DESC`,
    [req.user.id]
  );
  return res.json({ success: true, data: rows });
});

router.post('/', authorizeRoles('admin'), async (req, res) => {
  const { employee_id: employeeId, date, status } = req.body || {};
  if (!Number.isInteger(employeeId) || employeeId < 1 || !validDate(date) || !['present', 'absent'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Valid employee_id, date (YYYY-MM-DD) and status are required' });
  }

  try {
    await pool.execute(
      `INSERT INTO attendance (employee_id, date, status) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [employeeId, date, status]
    );
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }
    throw error;
  }

  const [rows] = await pool.execute(
    'SELECT id, employee_id, `date`, status FROM attendance WHERE employee_id = ? AND `date` = ?',
    [employeeId, date]
  );
  return res.json({ success: true, data: rows[0] });
});

router.get('/', authorizeRoles('admin'), async (req, res) => {
  const { date, employee_id: employeeId } = req.query;
  if (date !== undefined && !validDate(date)) return res.status(400).json({ success: false, message: 'date must use YYYY-MM-DD format' });
  if (employeeId !== undefined && (!/^\d+$/.test(employeeId) || Number(employeeId) < 1)) {
    return res.status(400).json({ success: false, message: 'employee_id must be a positive integer' });
  }

  const conditions = [];
  const values = [];
  if (date !== undefined) {
    conditions.push('a.date = ?');
    values.push(date);
  }
  if (employeeId !== undefined) {
    conditions.push('a.employee_id = ?');
    values.push(employeeId);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT a.id, a.employee_id, a.date, a.status, e.emp_code, e.name
     FROM attendance a JOIN employees e ON e.id = a.employee_id ${where}
     ORDER BY a.date DESC, e.name`,
    values
  );
  return res.json({ success: true, data: rows });
});

module.exports = router;
