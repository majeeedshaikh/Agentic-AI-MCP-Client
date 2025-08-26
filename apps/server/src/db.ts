import 'dotenv/config';
import Database from 'better-sqlite3';
import { resolve } from 'node:path';

// DATABASE_URL can be "file:/absolute/path/app.db" or a plain path
const raw = process.env.DATABASE_URL || '';
const dbPath = raw.startsWith('file:') ? raw.slice(5) : raw || resolve(process.cwd(), './app.db');

export const db = new Database(dbPath);

// Optional pragmas
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Debug: confirm which file is open
try {
  console.log('DB PATH rows:', db.prepare('PRAGMA database_list;').all());
} catch {}

//
// Ensure required tables exist (no-op if already created).
// Only creating `sessions` here since your other tables already exist.
//
db.exec(`
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

export const q = {
  // === YOUR existing queries (kept as-is) ===
  findUser: db.prepare('SELECT * FROM users WHERE name=? AND email=?'),
  createChat: db.prepare('INSERT INTO chats(id, user_id) VALUES(?, ?)'),
  deleteChat: db.prepare('DELETE FROM chats WHERE id=?'),
  insertMessage: db.prepare('INSERT INTO messages(id, chat_id, role, content) VALUES(?,?,?,?)'),
  listChats: db.prepare('SELECT id, created_at FROM chats WHERE user_id=? ORDER BY created_at DESC'),
  listMessages: db.prepare('SELECT id, role, content, created_at FROM messages WHERE chat_id=? ORDER BY created_at ASC'),
  upsertServerStatus: db.prepare(`
    INSERT INTO server_status(name,status,last_heartbeat,pid,updated_at)
    VALUES(?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(name) DO UPDATE SET
      status=excluded.status,
      last_heartbeat=excluded.last_heartbeat,
      pid=excluded.pid,
      updated_at=CURRENT_TIMESTAMP
  `),
  listServerStatus: db.prepare('SELECT * FROM server_status ORDER BY name'),
  logInvocation: db.prepare(`
    INSERT INTO tool_invocations(id, chat_id, tool_name, args_json, status, duration_ms)
    VALUES(?,?,?,?,?,?)
  `),
  updateInvocationStatus: db.prepare(`
    UPDATE tool_invocations 
    SET status = ?, duration_ms = ? 
    WHERE id = ?
  `),

  // === Added aliases used by the routes we wrote ===
  getUser: db.prepare('SELECT id, name, email FROM users WHERE name=? AND email=? LIMIT 1'),
  createSession: db.prepare('INSERT INTO sessions(token, user_id) VALUES(?, ?)'),
  getSession: db.prepare('SELECT user_id FROM sessions WHERE token = ?'),
};
Object.assign(q, {
  createSession: db.prepare('INSERT INTO sessions(token, user_id) VALUES(?, ?)'),
  getSession:   db.prepare('SELECT user_id FROM sessions WHERE token = ?'),
});