const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', authenticate, authorizeRoles('admin'), async (req, res) => {
  const [[employeeStats]] = await pool.execute(
    `SELECT COUNT(*) AS totalEmployees,
            COALESCE(SUM(a.status = 'present'), 0) AS presentToday
     FROM employees e
     LEFT JOIN attendance a ON a.employee_id = e.id AND a.date = CURDATE()`
  );
  const [[leaveStats]] = await pool.execute(
    "SELECT COUNT(*) AS pendingLeaves FROM leaves WHERE status = 'pending'"
  );
  const totalEmployees = Number(employeeStats.totalEmployees);
  const presentToday = Number(employeeStats.presentToday);
  return res.json({
    success: true,
    data: {
      totalEmployees,
      presentToday,
      absentToday: totalEmployees - presentToday,
      pendingLeaves: Number(leaveStats.pendingLeaves),
    },
  });
});

module.exports = router;
