import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const db = getDb();
    const user = await getSession();

    const shift = db
      .prepare(
        `SELECT s.*, 
                u.full_name as poster_name, u.avatar_url as poster_avatar, u.email as poster_email,
                u.profile_data as poster_profile, u.phone as poster_phone,
                c.name as category_name, c.slug as category_slug, c.icon as category_icon,
                c.fields_schema,
                (SELECT COUNT(*) FROM applications a WHERE a.shift_id = s.id) as application_count
         FROM shifts s
         JOIN users u ON s.poster_id = u.id
         JOIN categories c ON s.category_id = c.id
         WHERE s.id = ?`
      )
      .get(id);

    if (!shift) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 });
    }

    const result = {
      ...shift,
      requirements: JSON.parse(shift.requirements || '[]'),
      shift_data: JSON.parse(shift.shift_data || '{}'),
      poster_profile: JSON.parse(shift.poster_profile || '{}'),
      fields_schema: JSON.parse(shift.fields_schema || '{}'),
      is_owner: user?.id === shift.poster_id,
      has_applied: false,
      user_application: null,
    };

    // Check if current user has applied
    if (user) {
      const application = db
        .prepare('SELECT * FROM applications WHERE shift_id = ? AND applicant_id = ?')
        .get(id, user.id);
      if (application) {
        result.has_applied = true;
        result.user_application = application;
      }
    }

    return NextResponse.json({ shift: result });
  } catch (error) {
    console.error('Shift detail error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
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

    const body = await request.json();
    const allowedFields = [
      'title', 'description', 'location', 'start_time', 'end_time',
      'hourly_rate', 'urgency', 'status', 'requirements', 'shift_data',
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`${field} = ?`);
        if (field === 'requirements' || field === 'shift_data') {
          values.push(JSON.stringify(body[field]));
        } else {
          values.push(body[field]);
        }
      }
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE shifts SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    return NextResponse.json({ message: 'Shift updated successfully' });
  } catch (error) {
    console.error('Shift update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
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

    db.prepare("UPDATE shifts SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);

    // Notify applicants
    const applicants = db.prepare("SELECT applicant_id FROM applications WHERE shift_id = ? AND status = 'pending'").all(id);
    const insertNotif = db.prepare(
      'INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)'
    );
    for (const app of applicants) {
      insertNotif.run(
        app.applicant_id,
        'shift_cancelled',
        `The shift "${shift.title}" has been cancelled`,
        `/shifts/${id}`
      );
    }

    return NextResponse.json({ message: 'Shift cancelled successfully' });
  } catch (error) {
    console.error('Shift delete error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
