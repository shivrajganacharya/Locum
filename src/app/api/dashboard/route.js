import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const db = getDb();

    const myShifts = db.prepare(
      `SELECT s.*, c.name as category_name, c.icon as category_icon,
              (SELECT COUNT(*) FROM applications a WHERE a.shift_id = s.id) as application_count
       FROM shifts s JOIN categories c ON s.category_id = c.id
       WHERE s.poster_id = ? ORDER BY s.created_at DESC`
    ).all(user.id);

    const myApplications = db.prepare(
      `SELECT a.*, s.title as shift_title, s.location as shift_location,
              s.start_time, s.end_time, s.hourly_rate, s.status as shift_status,
              s.urgency, u.full_name as poster_name, c.icon as category_icon
       FROM applications a
       JOIN shifts s ON a.shift_id = s.id
       JOIN users u ON s.poster_id = u.id
       JOIN categories c ON s.category_id = c.id
       WHERE a.applicant_id = ? ORDER BY a.created_at DESC`
    ).all(user.id);

    const stats = {
      total_shifts: myShifts.length,
      open_shifts: myShifts.filter(s => s.status === 'open').length,
      filled_shifts: myShifts.filter(s => s.status === 'filled').length,
      total_applications: myApplications.length,
      pending_applications: myApplications.filter(a => a.status === 'pending').length,
      accepted_applications: myApplications.filter(a => a.status === 'accepted').length,
    };

    return NextResponse.json({
      shifts: myShifts.map(s => ({ ...s, requirements: JSON.parse(s.requirements || '[]'), shift_data: JSON.parse(s.shift_data || '{}') })),
      applications: myApplications,
      stats,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
