const Database = require('better-sqlite3');
const argon2 = require('argon2');
const path = require('path');

const db = new Database(path.join(__dirname, 'database.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'saida',
  color TEXT DEFAULT '#7c3aed',
  icon TEXT DEFAULT 'fa-tag'
);
CREATE TABLE IF NOT EXISTS accounts_payable (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT NOT NULL,
  category_id INTEGER,
  amount REAL NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS income_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'salario',
  amount REAL NOT NULL,
  expected_date TEXT,
  status TEXT NOT NULL DEFAULT 'pendente',
  notes TEXT
);
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT,
  supplier TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  total REAL NOT NULL,
  category_id INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER,
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  payment_method TEXT,
  notes TEXT,
  invoice_id INTEGER,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY(invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  limit_amount REAL NOT NULL,
  UNIQUE(category_id, month, year),
  FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`);

const defaults = [
  ['app_name', 'Home Finance'],
  ['currency', 'BRL'],
  ['theme_accent', '#00f5d4']
];
const insSetting = db.prepare('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)');
for (const [k, v] of defaults) insSetting.run(k, v);

async function seedAdmin() {
  const row = db.prepare('SELECT id FROM users WHERE username = ?').get('adm');
  if (!row) {
    const hash = await argon2.hash('Adm@1234');
    db.prepare('INSERT INTO users(username,password_hash,name,role) VALUES(?,?,?,?)')
      .run('adm', hash, 'Administrador', 'admin');
    console.log('Admin padrão criado: adm / Adm@1234');
  }
}

const seedCats = db.prepare('SELECT COUNT(*) as c FROM categories').get();
if (seedCats.c === 0) {
  const ins = db.prepare('INSERT INTO categories(name,type,color,icon) VALUES(?,?,?,?)');
  [
    ['Moradia', 'saida', '#ff6b6b', 'fa-house'],
    ['Alimentação', 'saida', '#ffd166', 'fa-utensils'],
    ['Transporte', 'saida', '#06d6a0', 'fa-car'],
    ['Saúde', 'saida', '#118ab2', 'fa-heart-pulse'],
    ['Lazer', 'saida', '#c77dff', 'fa-gamepad'],
    ['Salário', 'entrada', '#00f5d4', 'fa-sack-dollar'],
    ['Freelance', 'entrada', '#4cc9f0', 'fa-laptop-code']
  ].forEach(c => ins.run(...c));
}

module.exports = { db, seedAdmin, argon2 };
