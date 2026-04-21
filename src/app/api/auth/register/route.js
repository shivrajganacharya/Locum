import { getDb } from '@/lib/db';
import { hashPassword, createSession } from '@/lib/auth';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password, full_name, phone, category_id, profile_data } = body;

    if (!email || !password || !full_name || !category_id) {
      return NextResponse.json(
        { error: 'Email, password, full name, and category are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Check if email already exists
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    // Verify category exists
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
    if (!category) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 });
    }

    const password_hash = await hashPassword(password);

    const result = db
      .prepare(
        'INSERT INTO users (email, password_hash, full_name, phone, category_id, profile_data) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(email, password_hash, full_name, phone || null, category_id, JSON.stringify(profile_data || {}));

    // Create session
    const { sessionId, expiresAt } = createSession(result.lastInsertRowid);

    const cookieStore = await cookies();
    cookieStore.set('session_id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(expiresAt),
      path: '/',
    });

    return NextResponse.json(
      {
        user: {
          id: result.lastInsertRowid,
          email,
          full_name,
          category_id,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
