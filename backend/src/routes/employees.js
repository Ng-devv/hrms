const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const employeeFields = [
  'name', 'phone', 'department', 'designation', 'joining_date', 'skills', 'experience_years',
];

function validEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validOptionalTextFields(body, fields) {
  return fields.every((field) => body[field] === undefined || body[field] === null || typeof body[field] === 'string');
}

function isDuplicateEmail(error) {
  return error.code === 'ER_DUP_ENTRY' && String(error.message).includes('email');
}

function handleDatabaseError(error, res) {
  if (isDuplicateEmail(error)) {
    return res.status(409).json({ success: false, message: 'Email already exists' });
  }
  throw error;
}

router.use(authenticate);

router.get('/me', async (req, res) => {
  if (req.user.role !== 'employee') {
    return res.status(403).json({ success: false, message: 'Employee access required' });
  }
  const [rows] = await pool.execute(
    `SELECT e.id, e.user_id, u.email, e.emp_code, e.name, e.phone, e.department,
            e.designation, e.joining_date, e.skills, e.experience_years, e.created_at
     FROM employees e JOIN users u ON u.id = e.user_id WHERE e.user_id = ?`,
    [req.user.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
  return res.json({ success: true, data: rows[0] });
});

router.use(authorizeRoles('admin'));

router.post('/', async (req, res) => {
  const body = req.body || {};
  const required = ['email', 'password', 'name', 'department', 'designation', 'joining_date'];
  if (required.some((field) => body[field] === undefined || body[field] === null || body[field] === '')) {
    return res.status(400).json({ success: false, message: 'Email, password, name, department, designation and joining_date are required' });
  }
  if (!validEmail(body.email) || typeof body.password !== 'string' || body.password.length < 6 || typeof body.name !== 'string' || !body.name.trim()) {
    return res.status(400).json({ success: false, message: 'Provide a valid email, password (at least 6 characters) and name' });
  }
  if (!validOptionalTextFields(body, ['phone', 'department', 'designation', 'skills']) || !body.department.trim() || !body.designation.trim()) {
    return res.status(400).json({ success: false, message: 'Department and designation must be non-empty text; phone and skills must be text' });
  }
  if (!validDate(body.joining_date) || (body.experience_years !== undefined && (!Number.isInteger(body.experience_years) || body.experience_years < 0))) {
    return res.status(400).json({ success: false, message: 'Provide a valid joining_date and non-negative whole number experience_years' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const hashedPassword = await bcrypt.hash(body.password, 10);
    const [userResult] = await connection.execute(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [body.email.trim(), hashedPassword, 'employee']
    );
    const employeeCode = `EMP${String(userResult.insertId).padStart(3, '0')}`;
    const [employeeResult] = await connection.execute(
      `INSERT INTO employees
        (user_id, emp_code, name, phone, department, designation, joining_date, skills, experience_years)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userResult.insertId, employeeCode, body.name.trim(), body.phone || null, body.department, body.designation,
        body.joining_date, body.skills || null, body.experience_years ?? 0]
    );
    await connection.commit();
    const [rows] = await pool.execute(
      `SELECT e.id, e.user_id, u.email, e.emp_code, e.name, e.phone, e.department,
              e.designation, e.joining_date, e.skills, e.experience_years, e.created_at
       FROM employees e JOIN users u ON u.id = e.user_id WHERE e.id = ?`,
      [employeeResult.insertId]
    );
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    await connection.rollback();
    return handleDatabaseError(error, res);
  } finally {
    connection.release();
  }
});

router.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? `%${req.query.search.trim()}%` : null;
  const [rows] = await pool.execute(
    `SELECT e.id, e.user_id, u.email, e.emp_code, e.name, e.phone, e.department,
            e.designation, e.joining_date, e.skills, e.experience_years, e.created_at
     FROM employees e JOIN users u ON u.id = e.user_id
     WHERE (? IS NULL OR e.name LIKE ? OR e.emp_code LIKE ? OR e.department LIKE ? OR e.designation LIKE ? OR u.email LIKE ?)
     ORDER BY e.id`,
    [search, search, search, search, search, search]
  );
  return res.json({ success: true, data: rows });
});

router.get('/:id', async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid employee id' });
  const [rows] = await pool.execute(
    `SELECT e.id, e.user_id, u.email, e.emp_code, e.name, e.phone, e.department,
            e.designation, e.joining_date, e.skills, e.experience_years, e.created_at
     FROM employees e JOIN users u ON u.id = e.user_id WHERE e.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
  return res.json({ success: true, data: rows[0] });
});

router.put('/:id', async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid employee id' });
  const body = req.body || {};
  const updates = employeeFields.filter((field) => Object.prototype.hasOwnProperty.call(body, field));
  if (!updates.length && !Object.prototype.hasOwnProperty.call(body, 'email')) {
    return res.status(400).json({ success: false, message: 'Provide at least one employee field to update' });
  }
  if (body.email !== undefined && !validEmail(body.email)) return res.status(400).json({ success: false, message: 'Provide a valid email' });
  if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) return res.status(400).json({ success: false, message: 'Name cannot be empty' });
  if (!validOptionalTextFields(body, ['phone', 'department', 'designation', 'skills'])) {
    return res.status(400).json({ success: false, message: 'Phone, department, designation and skills must be text' });
  }
  if (body.joining_date !== undefined && body.joining_date !== null && !validDate(body.joining_date)) return res.status(400).json({ success: false, message: 'Provide a valid joining_date' });
  if (body.experience_years !== undefined && (!Number.isInteger(body.experience_years) || body.experience_years < 0)) {
    return res.status(400).json({ success: false, message: 'experience_years must be a non-negative whole number' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute('SELECT id, user_id FROM employees WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!existing.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }
    if (updates.length) {
      const assignments = updates.map((field) => `\`${field}\` = ?`).join(', ');
      const values = updates.map((field) => field === 'name' ? body[field].trim() : body[field]);
      await connection.execute(`UPDATE employees SET ${assignments} WHERE id = ?`, [...values, req.params.id]);
    }
    if (body.email !== undefined) {
      await connection.execute('UPDATE users SET email = ? WHERE id = ?', [body.email.trim(), existing[0].user_id]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    return handleDatabaseError(error, res);
  } finally {
    connection.release();
  }

  const [rows] = await pool.execute(
    `SELECT e.id, e.user_id, u.email, e.emp_code, e.name, e.phone, e.department,
            e.designation, e.joining_date, e.skills, e.experience_years, e.created_at
     FROM employees e JOIN users u ON u.id = e.user_id WHERE e.id = ?`,
    [req.params.id]
  );
  return res.json({ success: true, data: rows[0] });
});

router.delete('/:id', async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid employee id' });
  const [rows] = await pool.execute('SELECT user_id FROM employees WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
  await pool.execute('DELETE FROM users WHERE id = ?', [rows[0].user_id]);
  return res.json({ success: true, data: { message: 'Employee deleted' } });
});

module.exports = router;
