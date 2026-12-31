require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { db, seedAdmin, argon2 } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'hf-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') return res.status(403).send('Acesso negado');
  next();
}
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.appName = db.prepare("SELECT value FROM settings WHERE key='app_name'").get()?.value || 'Home Finance';
  res.locals.path = req.path;
  next();
});

const fmtBRL = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0,10); };
const monthEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth()+1, 0).toISOString().slice(0,10); };

// AUTH
app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('login', { error: null });
});
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get((username || '').trim());
  if (!user) return res.render('login', { error: 'Usuário ou senha inválidos.' });
  try {
    const ok = await argon2.verify(user.password_hash, password || '');
    if (!ok) return res.render('login', { error: 'Usuário ou senha inválidos.' });
  } catch {
    return res.render('login', { error: 'Usuário ou senha inválidos.' });
  }
  req.session.user = { id: user.id, username: user.username, name: user.name, role: user.role };
  res.redirect('/');
});
app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/login')));

// DASHBOARD
app.get('/', requireAuth, (req, res) => {
  const mStart = monthStart();
  const mEnd = monthEnd();
  const totalIn = db.prepare("SELECT COALESCE(SUM(amount),0) t FROM transactions WHERE type='entrada' AND date BETWEEN ? AND ?").get(mStart, mEnd).t;
  const totalOut = db.prepare("SELECT COALESCE(SUM(amount),0) t FROM transactions WHERE type='saida' AND date BETWEEN ? AND ?").get(mStart, mEnd).t;
  const pendingPay = db.prepare("SELECT COALESCE(SUM(amount),0) t FROM accounts_payable WHERE status='pendente'").get().t;
  const pendingIn = db.prepare("SELECT COALESCE(SUM(amount),0) t FROM income_sources WHERE status='pendente'").get().t;
  const recent = db.prepare(`SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id ORDER BY t.date DESC, t.id DESC LIMIT 8`).all();
  const byCat = db.prepare(`SELECT c.name, c.color, COALESCE(SUM(t.amount),0) total
    FROM categories c LEFT JOIN transactions t ON t.category_id=c.id AND t.type='saida' AND t.date BETWEEN ? AND ?
    WHERE c.type='saida' GROUP BY c.id ORDER BY total DESC`).all(mStart, mEnd);
  const upcoming = db.prepare(`SELECT a.*, c.name as category_name FROM accounts_payable a LEFT JOIN categories c ON c.id=a.category_id
    WHERE a.status='pendente' ORDER BY a.due_date ASC LIMIT 6`).all();
  res.render('dashboard', { totalIn, totalOut, balance: totalIn - totalOut, pendingPay, pendingIn, recent, byCat, upcoming, fmtBRL, today: today() });
});

// CONTAS A PAGAR
app.get('/contas', requireAuth, (req, res) => {
  const items = db.prepare(`SELECT a.*, c.name as category_name, c.color as category_color FROM accounts_payable a
    LEFT JOIN categories c ON c.id=a.category_id ORDER BY a.status ASC, a.due_date ASC`).all();
  const categories = db.prepare("SELECT * FROM categories WHERE type='saida' ORDER BY name").all();
  res.render('contas', { items, categories, fmtBRL, today: today() });
});
app.post('/contas', requireAuth, (req, res) => {
  const { description, category_id, amount, due_date, status, notes } = req.body;
  db.prepare(`INSERT INTO accounts_payable(description,category_id,amount,due_date,status,notes) VALUES(?,?,?,?,?,?)`)
    .run(description, category_id || null, parseFloat(amount)||0, due_date, status || 'pendente', notes || '');
  res.redirect('/contas');
});
app.post('/contas/:id/pagar', requireAuth, (req, res) => {
  const item = db.prepare('SELECT * FROM accounts_payable WHERE id=?').get(req.params.id);
  if (item) {
    db.prepare("UPDATE accounts_payable SET status='pago' WHERE id=?").run(req.params.id);
    db.prepare(`INSERT INTO transactions(type,description,category_id,amount,date,notes) VALUES('saida',?,?,?,?,?)`)
      .run(item.description, item.category_id, item.amount, today(), 'Gerado de conta a pagar');
  }
  res.redirect('/contas');
});
app.post('/contas/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM accounts_payable WHERE id=?').run(req.params.id);
  res.redirect('/contas');
});

// CATEGORIAS
app.get('/categorias', requireAuth, (req, res) => {
  const items = db.prepare('SELECT * FROM categories ORDER BY type, name').all();
  res.render('categorias', { items });
});
app.post('/categorias', requireAuth, (req, res) => {
  const { name, type, color, icon } = req.body;
  db.prepare('INSERT INTO categories(name,type,color,icon) VALUES(?,?,?,?)')
    .run(name, type, color || '#7c3aed', icon || 'fa-tag');
  res.redirect('/categorias');
});
app.post('/categorias/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM categories WHERE id=?').run(req.params.id);
  res.redirect('/categorias');
});

// RECEBIMENTOS / FONTES
app.get('/recebimentos', requireAuth, (req, res) => {
  const items = db.prepare('SELECT * FROM income_sources ORDER BY status ASC, expected_date ASC').all();
  res.render('recebimentos', { items, fmtBRL, today: today() });
});
app.post('/recebimentos', requireAuth, (req, res) => {
  const { name, type, amount, expected_date, status, notes } = req.body;
  db.prepare(`INSERT INTO income_sources(name,type,amount,expected_date,status,notes) VALUES(?,?,?,?,?,?)`)
    .run(name, type, parseFloat(amount)||0, expected_date || null, status || 'pendente', notes || '');
  res.redirect('/recebimentos');
});
app.post('/recebimentos/:id/receber', requireAuth, (req, res) => {
  const item = db.prepare('SELECT * FROM income_sources WHERE id=?').get(req.params.id);
  if (item) {
    db.prepare("UPDATE income_sources SET status='recebido' WHERE id=?").run(req.params.id);
    const cat = db.prepare("SELECT id FROM categories WHERE type='entrada' ORDER BY id LIMIT 1").get();
    db.prepare(`INSERT INTO transactions(type,description,category_id,amount,date,notes) VALUES('entrada',?,?,?,?,?)`)
      .run(item.name, cat ? cat.id : null, item.amount, today(), 'Gerado de recebimento');
  }
  res.redirect('/recebimentos');
});
app.post('/recebimentos/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM income_sources WHERE id=?').run(req.params.id);
  res.redirect('/recebimentos');
});

// NOTAS FISCAIS
app.get('/notas', requireAuth, (req, res) => {
  const items = db.prepare(`SELECT n.*, c.name as category_name FROM invoices n
    LEFT JOIN categories c ON c.id=n.category_id ORDER BY n.issue_date DESC, n.id DESC`).all();
  const categories = db.prepare("SELECT * FROM categories WHERE type='saida' ORDER BY name").all();
  res.render('notas', { items, categories, fmtBRL });
});
app.post('/notas', requireAuth, (req, res) => {
  const { number, supplier, issue_date, total, category_id, notes } = req.body;
  const info = db.prepare(`INSERT INTO invoices(number,supplier,issue_date,total,category_id,notes) VALUES(?,?,?,?,?,?)`)
    .run(number || '', supplier, issue_date, parseFloat(total)||0, category_id || null, notes || '');
  // também lança como saída
  db.prepare(`INSERT INTO transactions(type,description,category_id,amount,date,notes,invoice_id) VALUES('saida',?,?,?,?,?,?)`)
    .run(`NF ${number || ''} - ${supplier}`.trim(), category_id || null, parseFloat(total)||0, issue_date, notes || '', info.lastInsertRowid);
  res.redirect('/notas');
});
app.post('/notas/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM invoices WHERE id=?').run(req.params.id);
  res.redirect('/notas');
});

// ORÇAMENTOS
app.get('/orcamentos', requireAuth, (req, res) => {
  const month = parseInt(req.query.month || (new Date().getMonth()+1));
  const year = parseInt(req.query.year || new Date().getFullYear());
  const categories = db.prepare("SELECT * FROM categories WHERE type='saida' ORDER BY name").all();
  const budgets = db.prepare(`SELECT b.*, c.name as category_name, c.color, c.icon,
    (SELECT COALESCE(SUM(t.amount),0) FROM transactions t WHERE t.category_id=b.category_id AND t.type='saida'
      AND strftime('%m', t.date)=printf('%02d', b.month) AND strftime('%Y', t.date)=CAST(b.year AS TEXT)) as spent
    FROM budgets b JOIN categories c ON c.id=b.category_id WHERE b.month=? AND b.year=? ORDER BY c.name`).all(month, year);
  res.render('orcamentos', { budgets, categories, month, year, fmtBRL });
});
app.post('/orcamentos', requireAuth, (req, res) => {
  const { category_id, month, year, limit_amount } = req.body;
  db.prepare(`INSERT INTO budgets(category_id,month,year,limit_amount) VALUES(?,?,?,?)
    ON CONFLICT(category_id,month,year) DO UPDATE SET limit_amount=excluded.limit_amount`)
    .run(category_id, parseInt(month), parseInt(year), parseFloat(limit_amount)||0);
  res.redirect(`/orcamentos?month=${month}&year=${year}`);
});
app.post('/orcamentos/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM budgets WHERE id=?').run(req.params.id);
  res.redirect('/orcamentos');
});

// TRANSAÇÕES (ENTRADAS/SAÍDAS)
app.get('/transacoes', requireAuth, (req, res) => {
  const filter = req.query.type || 'all';
  let sql = `SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id`;
  const params = [];
  if (filter === 'entrada' || filter === 'saida') { sql += ' WHERE t.type=?'; params.push(filter); }
  sql += ' ORDER BY t.date DESC, t.id DESC LIMIT 200';
  const items = db.prepare(sql).all(...params);
  const categories = db.prepare('SELECT * FROM categories ORDER BY type, name').all();
  res.render('transacoes', { items, categories, filter, fmtBRL, today: today() });
});
app.post('/transacoes', requireAuth, (req, res) => {
  const { type, description, category_id, amount, date, payment_method, notes } = req.body;
  db.prepare(`INSERT INTO transactions(type,description,category_id,amount,date,payment_method,notes) VALUES(?,?,?,?,?,?,?)`)
    .run(type, description, category_id || null, parseFloat(amount)||0, date, payment_method || '', notes || '');
  res.redirect('/transacoes?type=' + (type || 'all'));
});
app.post('/transacoes/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM transactions WHERE id=?').run(req.params.id);
  res.redirect('/transacoes');
});

// CONFIGURAÇÕES (ADMIN)
app.get('/config', requireAuth, requireAdmin, (req, res) => {
  const users = db.prepare('SELECT id,username,name,role,created_at FROM users ORDER BY id').all();
  const settings = {};
  db.prepare('SELECT key,value FROM settings').all().forEach(r => settings[r.key] = r.value);
  res.render('config', { users, settings, msg: req.query.msg || null, err: req.query.err || null });
});
app.post('/config/settings', requireAuth, requireAdmin, (req, res) => {
  const { app_name, currency, theme_accent } = req.body;
  const up = db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  up.run('app_name', (app_name || 'Home Finance').slice(0, 60));
  up.run('currency', (currency || 'BRL').slice(0,10));
  up.run('theme_accent', (theme_accent || '#00f5d4').slice(0,20));
  res.redirect('/config?msg=Configurações salvas');
});
app.post('/config/users', requireAuth, requireAdmin, async (req, res) => {
  const { name, username, password, role } = req.body;
  if (!username || !password || !name) return res.redirect('/config?err=Preencha todos os campos');
  try {
    const hash = await argon2.hash(password);
    db.prepare('INSERT INTO users(username,password_hash,name,role) VALUES(?,?,?,?)')
      .run(username.trim(), hash, name.trim(), role === 'admin' ? 'admin' : 'user');
    res.redirect('/config?msg=Usuário criado');
  } catch (e) {
    res.redirect('/config?err=Usuário já existe ou inválido');
  }
});
app.post('/config/users/:id/delete', requireAuth, requireAdmin, (req, res) => {
  if (parseInt(req.params.id) === req.session.user.id) return res.redirect('/config?err=Não é possível remover a si mesmo');
  db.prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.redirect('/config?msg=Usuário removido');
});
app.post('/config/users/:id/password', requireAuth, requireAdmin, async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 4) return res.redirect('/config?err=Senha muito curta');
  const hash = await argon2.hash(password);
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash, req.params.id);
  res.redirect('/config?msg=Senha atualizada');
});

seedAdmin().then(() => {
  app.listen(PORT, () => console.log(`Home Finance rodando em http://localhost:${PORT}`));
}).catch(err => { console.error('Erro ao iniciar:', err); process.exit(1); });
