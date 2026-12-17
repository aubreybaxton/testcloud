require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'testdb',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: { rejectUnauthorized: false },
  connectTimeout: 10000
});

// Root Route: Render form & list existing persons
app.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Persons ORDER BY PersonID ASC');
    res.render('index', { persons: rows, error: null, success: req.query.success || null });
  } catch (err) {
    console.error(err);
    res.render('index', { persons: [], error: 'Failed to fetch records from database.', success: null });
  }
});

// Handle Form Submission: Insert a new person
app.post('/add-person', async (req, res) => {
  const { PersonID, LastName, FirstName, Address, City } = req.body;

  try {
    const sql = `
      INSERT INTO Persons (PersonID, LastName, FirstName, Address, City)
      VALUES (?, ?, ?, ?, ?)
    `;
    await pool.query(sql, [
      parseInt(PersonID, 10),
      LastName,
      FirstName || null,
      Address || null,
      City || null
    ]);

    res.redirect('/?success=Person+added+successfully!');
  } catch (err) {
    console.error(err);
    const [rows] = await pool.query('SELECT * FROM Persons ORDER BY PersonID ASC').catch(() => [[]]);
    const errorMsg = err.code === 'ER_DUP_ENTRY'
      ? `A person with PersonID ${PersonID} already exists.`
      : 'Database error: ' + err.message;

    res.render('index', { persons: rows, error: errorMsg, success: null });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});