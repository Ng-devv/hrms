const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

async function getUserDetails(userId) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.email, u.role, e.name, e.id AS employee_id
     FROM users u
     LEFT JOIN employees e ON e.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );
  return rows[0] || null;
}

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const [rows] = await pool.execute('SELECT id, email, password, role FROM users WHERE email = ? LIMIT 1', [email.trim()]);
  if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const user = await getUserDetails(rows[0].id);
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  return res.json({ success: true, data: { token, user } });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await getUserDetails(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  return res.json({ success: true, data: user });
});

module.exports = router;
