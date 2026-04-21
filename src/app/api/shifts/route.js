import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);

    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'open';
    const urgency = searchParams.get('urgency');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const offset = (page - 1) * limit;

    let query = `
      SELECT s.*, 
             u.full_name as poster_name, u.avatar_url as poster_avatar,
             c.name as category_name, c.slug as category_slug, c.icon as category_icon,
             (SELECT COUNT(*) FROM applications a WHERE a.shift_id = s.id) as application_count
      FROM shifts s
      JOIN users u ON s.poster_id = u.id
      JOIN categories c ON s.category_id = c.id
      WHERE 1=1
    `;
    let countQuery = `SELECT COUNT(*) as total FROM shifts s WHERE 1=1`;
    const params = [];
    const countParams = [];

    if (status) {
      query += ' AND s.status = ?';
      countQuery += ' AND s.status = ?';
      params.push(status);
      countParams.push(status);
    }

    if (category) {
      query += ' AND c.slug = ?';
      countQuery += ' AND s.category_id = (SELECT id FROM categories WHERE slug = ?)';
      params.push(category);
      countParams.push(category);
    }

    if (urgency) {
      query += ' AND s.urgency = ?';
      countQuery += ' AND s.urgency = ?';
      params.push(urgency);
      countParams.push(urgency);
    }

    if (search) {
      query += ' AND (s.title LIKE ? OR s.location LIKE ? OR s.description LIKE ?)';
      countQuery += ' AND (s.title LIKE ? OR s.location LIKE ? OR s.description LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY s.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const shifts = db.prepare(query).all(...params);
    const { total } = db.prepare(countQuery).get(...countParams);

    return NextResponse.json({
      shifts: shifts.map((s) => ({
        ...s,
        requirements: JSON.parse(s.requirements || '[]'),
        shift_data: JSON.parse(s.shift_data || '{}'),
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Shifts list error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      description,
      location,
      lat,
      lng,
      start_time,
      end_time,
      hourly_rate,
      currency,
      urgency,
      requirements,
      shift_data,
    } = body;

    if (!title || !start_time || !end_time) {
      return NextResponse.json(
        { error: 'Title, start time, and end time are required' },
        { status: 400 }
      );
    }

    const db = getDb();

    const result = db
      .prepare(
        `INSERT INTO shifts (poster_id, category_id, title, description, location, lat, lng, 
         start_time, end_time, hourly_rate, currency, urgency, requirements, shift_data)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        user.id,
        user.category_id,
        title,
        description || '',
        location || '',
        lat || null,
        lng || null,
        start_time,
        end_time,
        hourly_rate || null,
        currency || 'USD',
        urgency || 'medium',
        JSON.stringify(requirements || []),
        JSON.stringify(shift_data || {})
      );

    return NextResponse.json(
      { id: result.lastInsertRowid, message: 'Shift created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Shift creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
