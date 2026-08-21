const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'auth.db');
const JWT_SECRET = process.env.JWT_SECRET || 'navix-port-ai-control-tower-2024-secret';
const JWT_EXPIRY = '30m';

let db;

async function initDB() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'operator',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  saveDB();
  // Seed default operator
  const rows = db.exec('SELECT id FROM users WHERE email = ?', ['operator@navix.gov']);
  if (!rows.length || !rows[0].values.length) {
    const hash = bcrypt.hashSync('navix123', 10);
    db.run('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)', ['operator@navix.gov', hash, 'Port Operator', 'admin']);
    saveDB();
  }
}

function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function queryOne(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const cols = stmt.getColumnNames();
    const vals = stmt.get();
    stmt.free();
    const row = {};
    cols.forEach((c, i) => row[c] = vals[i]);
    return row;
  }
  stmt.free();
  return null;
}

function register(email, password, name) {
  const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw new Error('Email already registered');
  const hash = bcrypt.hashSync(password, 10);
  db.run('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)', [email, hash, name || 'Operator', 'operator']);
  saveDB();
  const user = queryOne('SELECT id, email, name, role, created_at FROM users WHERE email = ?', [email]);
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
  return { user, token };
}

function login(email, password) {
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) throw new Error('Invalid credentials');
  if (!bcrypt.compareSync(password, user.password_hash)) throw new Error('Invalid credentials');
  const { password_hash, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
  return { user: safeUser, token };
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = verifyToken(authHeader.split(' ')[1]);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { initDB, register, login, verifyToken, authMiddleware };
