import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const db = getDb();
    const profile = db.prepare(
      `SELECT u.*, c.name as category_name, c.slug as category_slug, c.fields_schema
       FROM users u LEFT JOIN categories c ON u.category_id = c.id WHERE u.id = ?`
    ).get(user.id);

    return NextResponse.json({
      profile: {
        ...profile,
        password_hash: undefined,
        profile_data: JSON.parse(profile.profile_data || '{}'),
        fields_schema: JSON.parse(profile.fields_schema || '{}'),
      },
    });
  } catch (error) {
    console.error('Profile error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const body = await request.json();
    const db = getDb();
    const { full_name, phone, profile_data } = body;

    const updates = [];
    const values = [];

    if (full_name) { updates.push('full_name = ?'); values.push(full_name); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
    if (profile_data) { updates.push('profile_data = ?'); values.push(JSON.stringify(profile_data)); }

    if (updates.length > 0) {
      values.push(user.id);
      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    return NextResponse.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
