import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    const db = getDb();

    const shift = db.prepare('SELECT * FROM shifts WHERE id = ?').get(id);
    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 });
    }
    if (shift.poster_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const applications = db
      .prepare(
        `SELECT a.*, u.full_name, u.email, u.avatar_url, u.profile_data, u.phone,
                c.name as category_name
         FROM applications a
         JOIN users u ON a.applicant_id = u.id
         LEFT JOIN categories c ON u.category_id = c.id
         WHERE a.shift_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(id);

    return NextResponse.json({
      applications: applications.map((a) => ({
        ...a,
        profile_data: JSON.parse(a.profile_data || '{}'),
      })),
    });
  } catch (error) {
    console.error('Applications list error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    const db = getDb();

    const shift = db.prepare('SELECT * FROM shifts WHERE id = ?').get(id);
    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 });
    }

    if (shift.status !== 'open') {
      return NextResponse.json({ error: 'This shift is no longer accepting applications' }, { status: 400 });
    }

    if (shift.poster_id === user.id) {
      return NextResponse.json({ error: 'You cannot apply to your own shift' }, { status: 400 });
    }

    // Check if already applied
    const existing = db
      .prepare('SELECT id FROM applications WHERE shift_id = ? AND applicant_id = ?')
      .get(id, user.id);
    if (existing) {
      return NextResponse.json({ error: 'You have already applied to this shift' }, { status: 409 });
    }

    const body = await request.json();
    const { cover_note } = body;

    db.prepare('INSERT INTO applications (shift_id, applicant_id, cover_note) VALUES (?, ?, ?)').run(
      id,
      user.id,
      cover_note || ''
    );

    // Notify shift owner
    db.prepare(
      'INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)'
    ).run(
      shift.poster_id,
      'new_application',
      `${user.full_name} applied to your shift "${shift.title}"`,
      `/shifts/${id}`
    );

    return NextResponse.json({ message: 'Application submitted successfully' }, { status: 201 });
  } catch (error) {
    console.error('Application creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
