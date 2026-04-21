const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('./db');
const { cookies } = require('next/headers');

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

async function hashPassword(plain) {
  return bcrypt.hashSync(plain, 10);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compareSync(plain, hash);
}

function createSession(userId) {
  const db = getDb();
  const sessionId = uuidv4();
  const expiresAt = new Date(Date.now() + SESSION_DURATION).toISOString();

  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
    sessionId,
    userId,
    expiresAt
  );

  // Clean up expired sessions occasionally
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());

  return { sessionId, expiresAt };
}

async function getSession() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session_id');

    if (!sessionCookie) return null;

    const db = getDb();
    const session = db
      .prepare(
        `SELECT s.*, u.id as user_id, u.email, u.full_name, u.avatar_url, u.phone, 
                u.category_id, u.profile_data, u.role, u.created_at as user_created_at,
                c.slug as category_slug, c.name as category_name
         FROM sessions s
         JOIN users u ON s.user_id = u.id
         LEFT JOIN categories c ON u.category_id = c.id
         WHERE s.id = ? AND s.expires_at > ?`
      )
      .get(sessionCookie.value, new Date().toISOString());

    if (!session) return null;

    return {
      id: session.user_id,
      email: session.email,
      full_name: session.full_name,
      avatar_url: session.avatar_url,
      phone: session.phone,
      category_id: session.category_id,
      category_slug: session.category_slug,
      category_name: session.category_name,
      profile_data: JSON.parse(session.profile_data || '{}'),
      role: session.role,
      created_at: session.user_created_at,
    };
  } catch {
    return null;
  }
}

function destroySession(sessionId) {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

module.exports = { hashPassword, verifyPassword, createSession, getSession, destroySession };
