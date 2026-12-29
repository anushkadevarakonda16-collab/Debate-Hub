require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '30kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: path.join(__dirname, '..', 'data') }),
  secret: process.env.SESSION_SECRET || 'development-secret-change-before-deploying',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProduction, maxAge: 1000 * 60 * 60 * 24 * 7 }
}));
app.use(express.static(path.join(__dirname, '..', 'public')));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
const categories = ['Technology', 'Education', 'Society', 'Environment', 'Politics', 'Science', 'Lifestyle', 'Other'];
const safeUser = user => user && ({ id: user.id, name: user.name, email: user.email, bio: user.bio, created_at: user.created_at });
const currentUser = req => req.session.userId ? db.prepare('SELECT id,name,email,bio,created_at FROM users WHERE id=?').get(req.session.userId) : null;
const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Please log in to continue.' });
  next();
};
const clean = value => typeof value === 'string' ? value.trim() : '';

app.get('/api/me', (req, res) => res.json({ user: safeUser(currentUser(req)) }));

app.post('/api/register', authLimiter, (req, res) => {
  const name = clean(req.body.name), email = clean(req.body.email).toLowerCase(), password = req.body.password || '';
  if (name.length < 2 || name.length > 50) return res.status(400).json({ error: 'Name must be 2–50 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8 || password.length > 100) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  try {
    const result = db.prepare('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)').run(name, email, bcrypt.hashSync(password, 12));
    req.session.userId = result.lastInsertRowid;
    res.status(201).json({ user: safeUser(currentUser(req)) });
  } catch (err) {
    if (String(err.code).includes('UNIQUE')) return res.status(409).json({ error: 'An account with this email already exists.' });
    res.status(500).json({ error: 'Could not create account.' });
  }
});

app.post('/api/login', authLimiter, (req, res) => {
  const email = clean(req.body.email).toLowerCase(), password = req.body.password || '';
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Incorrect email or password.' });
  req.session.userId = user.id;
  res.json({ user: safeUser(currentUser(req)) });
});

app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

const debateSelect = `
SELECT d.id,d.title,d.description,d.category,d.created_at,d.user_id,u.name AS author,
 (SELECT COUNT(*) FROM votes v WHERE v.debate_id=d.id AND v.choice='agree') AS agree_count,
 (SELECT COUNT(*) FROM votes v WHERE v.debate_id=d.id AND v.choice='disagree') AS disagree_count,
 (SELECT COUNT(*) FROM comments c WHERE c.debate_id=d.id) AS comment_count,
 (SELECT choice FROM votes v WHERE v.debate_id=d.id AND v.user_id=?) AS my_vote
FROM debates d JOIN users u ON u.id=d.user_id`;

app.get('/api/debates', (req, res) => {
  const q = clean(req.query.q), category = clean(req.query.category), sort = req.query.sort === 'trending' ? 'trending' : 'recent';
  let sql = debateSelect + ' WHERE 1=1', params = [req.session.userId || 0];
  if (q) { sql += ' AND (d.title LIKE ? OR d.description LIKE ? OR u.name LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (category && categories.includes(category)) { sql += ' AND d.category=?'; params.push(category); }
  sql += sort === 'trending' ? ' ORDER BY (agree_count + disagree_count + comment_count) DESC, d.created_at DESC' : ' ORDER BY d.created_at DESC';
  sql += ' LIMIT 100';
  res.json({ debates: db.prepare(sql).all(...params) });
});

app.post('/api/debates', requireAuth, (req, res) => {
  const title = clean(req.body.title), description = clean(req.body.description), category = clean(req.body.category);
  if (title.length < 8 || title.length > 120) return res.status(400).json({ error: 'Title must be 8–120 characters.' });
  if (description.length < 20 || description.length > 2000) return res.status(400).json({ error: 'Description must be 20–2,000 characters.' });
  if (!categories.includes(category)) return res.status(400).json({ error: 'Choose a valid category.' });
  const result = db.prepare('INSERT INTO debates(user_id,title,description,category) VALUES(?,?,?,?)').run(req.session.userId, title, description, category);
  res.status(201).json({ id: result.lastInsertRowid });
});

app.post('/api/debates/:id/vote', requireAuth, (req, res) => {
  const id = Number(req.params.id), choice = req.body.choice;
  if (!Number.isInteger(id) || !['agree','disagree'].includes(choice)) return res.status(400).json({ error: 'Invalid vote.' });
  if (!db.prepare('SELECT id FROM debates WHERE id=?').get(id)) return res.status(404).json({ error: 'Debate not found.' });
  const existing = db.prepare('SELECT choice FROM votes WHERE user_id=? AND debate_id=?').get(req.session.userId, id);
  if (existing && existing.choice === choice) db.prepare('DELETE FROM votes WHERE user_id=? AND debate_id=?').run(req.session.userId, id);
  else db.prepare(`INSERT INTO votes(user_id,debate_id,choice) VALUES(?,?,?)
    ON CONFLICT(user_id,debate_id) DO UPDATE SET choice=excluded.choice`).run(req.session.userId, id, choice);
  res.json({ ok: true });
});

app.get('/api/debates/:id/comments', (req, res) => {
  const rows = db.prepare(`SELECT c.id,c.parent_id,c.body,c.created_at,c.user_id,u.name AS author
    FROM comments c JOIN users u ON u.id=c.user_id WHERE c.debate_id=? ORDER BY c.created_at ASC`).all(Number(req.params.id));
  res.json({ comments: rows });
});

app.post('/api/debates/:id/comments', requireAuth, (req, res) => {
  const debateId = Number(req.params.id), body = clean(req.body.body), parentId = req.body.parentId ? Number(req.body.parentId) : null;
  if (!db.prepare('SELECT id FROM debates WHERE id=?').get(debateId)) return res.status(404).json({ error: 'Debate not found.' });
  if (body.length < 2 || body.length > 1000) return res.status(400).json({ error: 'Comment must be 2–1,000 characters.' });
  if (parentId && !db.prepare('SELECT id FROM comments WHERE id=? AND debate_id=?').get(parentId, debateId)) return res.status(400).json({ error: 'Invalid reply target.' });
  db.prepare('INSERT INTO comments(user_id,debate_id,parent_id,body) VALUES(?,?,?,?)').run(req.session.userId, debateId, parentId, body);
  res.status(201).json({ ok: true });
});

app.get('/api/users/:id', (req, res) => {
  const id = Number(req.params.id), user = db.prepare('SELECT id,name,bio,created_at FROM users WHERE id=?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const debates = db.prepare(`SELECT d.id,d.title,d.category,d.created_at,
    (SELECT COUNT(*) FROM votes v WHERE v.debate_id=d.id) AS vote_count,
    (SELECT COUNT(*) FROM comments c WHERE c.debate_id=d.id) AS comment_count
    FROM debates d WHERE d.user_id=? ORDER BY d.created_at DESC`).all(id);
  res.json({ user, debates });
});

app.put('/api/profile', requireAuth, (req, res) => {
  const name = clean(req.body.name), bio = clean(req.body.bio);
  if (name.length < 2 || name.length > 50 || bio.length > 240) return res.status(400).json({ error: 'Name must be 2–50 characters and bio up to 240.' });
  db.prepare('UPDATE users SET name=?,bio=? WHERE id=?').run(name, bio, req.session.userId);
  res.json({ user: safeUser(currentUser(req)) });
});

app.get('/api/leaderboard', (req, res) => {
  const rows = db.prepare(`SELECT u.id,u.name,
    (SELECT COUNT(*) FROM debates d WHERE d.user_id=u.id) AS debates,
    (SELECT COUNT(*) FROM votes v JOIN debates d ON d.id=v.debate_id WHERE d.user_id=u.id) AS votes_received,
    (SELECT COUNT(*) FROM comments c WHERE c.user_id=u.id) AS comments
    FROM users u ORDER BY (debates*3 + votes_received + comments) DESC LIMIT 10`).all();
  res.json({ users: rows });
});

app.get('/api/stats', (req, res) => res.json({
  debates: db.prepare('SELECT COUNT(*) n FROM debates').get().n,
  members: db.prepare('SELECT COUNT(*) n FROM users').get().n,
  arguments: db.prepare('SELECT COUNT(*) n FROM comments').get().n,
  votes: db.prepare('SELECT COUNT(*) n FROM votes').get().n
}));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.listen(PORT, () => console.log(`Debate Hub running at http://localhost:${PORT}`));
