require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

const accounts = [
  {
    email: 'admin@hrms.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    email: 'john.doe@hrms.com',
    password: 'Employee@123',
    role: 'employee',
    employee: {
      empCode: 'EMP001',
      name: 'John Doe',
      phone: '9876543210',
      department: 'Engineering',
      designation: 'Software Developer',
      joiningDate: '2024-01-15',
      skills: 'JavaScript, Node.js, React',
      experienceYears: 3,
    },
  },
  {
    email: 'jane.smith@hrms.com',
    password: 'Employee@123',
    role: 'employee',
    employee: {
      empCode: 'EMP002',
      name: 'Jane Smith',
      phone: '9876543211',
      department: 'Human Resources',
      designation: 'HR Executive',
      joiningDate: '2023-08-01',
      skills: 'Recruitment, Communication, Payroll',
      experienceYears: 4,
    },
  },
];

async function seed() {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const account of accounts) {
      const [existingUsers] = await connection.execute(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [account.email]
      );

      if (existingUsers.length > 0) {
        continue;
      }

      const hashedPassword = await bcrypt.hash(account.password, 10);
      const [userResult] = await connection.execute(
        'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
        [account.email, hashedPassword, account.role]
      );

      if (account.employee) {
        const employee = account.employee;
        await connection.execute(
          `INSERT INTO employees
            (user_id, emp_code, name, phone, department, designation, joining_date, skills, experience_years)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userResult.insertId,
            employee.empCode,
            employee.name,
            employee.phone,
            employee.department,
            employee.designation,
            employee.joiningDate,
            employee.skills,
            employee.experienceYears,
          ]
        );
      }
    }

    await connection.commit();
    console.log('Seed data created or already present.');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Unable to seed database:', error.message);
  process.exitCode = 1;
});
