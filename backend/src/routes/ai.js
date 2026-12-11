const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { createEmployeeSummary } = require('../services/aiService');

const router = express.Router();

router.post('/employee-summary/:id', authenticate, authorizeRoles('admin'), async (req, res) => {
  if (!/^\d+$/.test(req.params.id) || Number(req.params.id) < 1) {
    return res.status(400).json({ success: false, message: 'Invalid employee id' });
  }

  const [rows] = await pool.execute(
    `SELECT e.id, e.name, e.designation, e.department, e.skills, e.experience_years,
            e.joining_date, COUNT(a.id) AS attendance_count
     FROM employees e
     LEFT JOIN attendance a
       ON a.employee_id = e.id
       AND a.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       AND a.date <= CURDATE()
     WHERE e.id = ?
     GROUP BY e.id, e.name, e.designation, e.department, e.skills, e.experience_years, e.joining_date`,
    [req.params.id]
  );

  if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
  const summary = await createEmployeeSummary(rows[0]);
  return res.json({ success: true, data: { employee_id: rows[0].id, summary } });
});

module.exports = router;
