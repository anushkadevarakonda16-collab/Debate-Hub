const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'debatehub.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS debates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  debate_id INTEGER NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
  choice TEXT NOT NULL CHECK(choice IN ('agree','disagree')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, debate_id)
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  debate_id INTEGER NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_debates_created ON debates(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_debate ON comments(debate_id, created_at);
`);

const count = db.prepare('SELECT COUNT(*) AS count FROM debates').get().count;
if (count === 0) {
  const seedUser = db.prepare('SELECT id FROM users WHERE email = ?').get('community@debatehub.demo');
  let userId = seedUser && seedUser.id;
  if (!userId) {
    const bcrypt = require('bcryptjs');
    const result = db.prepare('INSERT INTO users(name,email,password_hash,bio) VALUES(?,?,?,?)')
      .run('Debate Hub Team', 'community@debatehub.demo', bcrypt.hashSync('DebateHub123!', 10), 'Welcome to the Debate Hub community.');
    userId = result.lastInsertRowid;
  }
  const add = db.prepare('INSERT INTO debates(user_id,title,description,category) VALUES(?,?,?,?)');
  const samples = [
    ['Should artificial intelligence be used in every classroom?', 'AI tools can personalize learning, but do they risk weakening independent thinking? Share your perspective and evidence.', 'Technology'],
    ['Is practical learning more valuable than theory?', 'Projects and internships build real-world skills. At the same time, theory gives us the foundation to innovate. Which should colleges prioritize?', 'Education'],
    ['Should social media platforms verify every account?', 'Identity verification may reduce abuse and misinformation, but it also raises privacy concerns. Where should the balance be?', 'Society'],
    ['Can renewable energy fully replace fossil fuels?', 'Discuss the technology, infrastructure and policy changes needed for a cleaner energy future.', 'Environment']
  ];
  samples.forEach(item => add.run(userId, ...item));
}

module.exports = db;
