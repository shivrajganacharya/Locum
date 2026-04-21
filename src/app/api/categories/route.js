import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const db = getDb();
    const categories = db
      .prepare(
        `SELECT c.*, 
                (SELECT COUNT(*) FROM shifts s WHERE s.category_id = c.id AND s.status = 'open') as open_shifts,
                (SELECT COUNT(*) FROM users u WHERE u.category_id = c.id) as professionals
         FROM categories c
         ORDER BY c.name`
      )
      .all();

    return NextResponse.json({
      categories: categories.map((c) => ({
        ...c,
        fields_schema: JSON.parse(c.fields_schema || '{}'),
      })),
    });
  } catch (error) {
    console.error('Categories error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
