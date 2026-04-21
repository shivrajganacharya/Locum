import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function PATCH(request, { params }) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const application = db.prepare(
      `SELECT a.*, s.poster_id, s.title as shift_title, s.id as shift_id
       FROM applications a JOIN shifts s ON a.shift_id = s.id WHERE a.id = ?`
    ).get(id);

    if (!application) return NextResponse.json({ error: 'Application not found' }, { status: 404 });

    const body = await request.json();
    const { status } = body;

    if (application.poster_id === user.id) {
      if (!['accepted', 'rejected'].includes(status))
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });

      db.prepare("UPDATE applications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(status, id);
      db.prepare('INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)').run(
        application.applicant_id,
        status === 'accepted' ? 'application_accepted' : 'application_rejected',
        `Your application for "${application.shift_title}" has been ${status}`,
        `/shifts/${application.shift_id}`
      );

      if (status === 'accepted') {
        db.prepare("UPDATE shifts SET status = 'filled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(application.shift_id);
        const others = db.prepare("SELECT id, applicant_id FROM applications WHERE shift_id = ? AND id != ? AND status = 'pending'").all(application.shift_id, id);
        for (const o of others) {
          db.prepare("UPDATE applications SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(o.id);
          db.prepare('INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)').run(
            o.applicant_id, 'application_rejected', `The shift "${application.shift_title}" has been filled`, `/shifts/${application.shift_id}`
          );
        }
      }
      return NextResponse.json({ message: `Application ${status}` });
    }

    if (application.applicant_id === user.id) {
      if (status !== 'withdrawn') return NextResponse.json({ error: 'You can only withdraw' }, { status: 400 });
      db.prepare("UPDATE applications SET status = 'withdrawn', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
      return NextResponse.json({ message: 'Application withdrawn' });
    }

    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  } catch (error) {
    console.error('Application update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
