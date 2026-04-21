function runMigrations(db) {
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      fields_schema TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      avatar_url TEXT,
      phone TEXT,
      category_id INTEGER REFERENCES categories(id),
      profile_data TEXT DEFAULT '{}',
      role TEXT DEFAULT 'professional',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poster_id INTEGER NOT NULL REFERENCES users(id),
      category_id INTEGER NOT NULL REFERENCES categories(id),
      title TEXT NOT NULL,
      description TEXT,
      location TEXT,
      lat REAL,
      lng REAL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      hourly_rate REAL,
      currency TEXT DEFAULT 'USD',
      urgency TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'open',
      requirements TEXT DEFAULT '[]',
      shift_data TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL REFERENCES shifts(id),
      applicant_id INTEGER NOT NULL REFERENCES users(id),
      cover_note TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(shift_id, applicant_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_shifts_category ON shifts(category_id);
    CREATE INDEX IF NOT EXISTS idx_shifts_status ON shifts(status);
    CREATE INDEX IF NOT EXISTS idx_shifts_poster ON shifts(poster_id);
    CREATE INDEX IF NOT EXISTS idx_applications_shift ON applications(shift_id);
    CREATE INDEX IF NOT EXISTS idx_applications_applicant ON applications(applicant_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  `);

  // Seed categories if empty
  const count = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (count.count === 0) {
    const insertCategory = db.prepare(
      'INSERT INTO categories (slug, name, description, icon, fields_schema) VALUES (?, ?, ?, ?, ?)'
    );

    insertCategory.run(
      'doctors',
      'Doctors',
      'Medical professionals including physicians, surgeons, and specialists seeking shift coverage at hospitals, clinics, and private practices.',
      '🩺',
      JSON.stringify({
        profile_fields: [
          { key: 'license_number', label: 'Medical License #', type: 'text', required: true },
          {
            key: 'specialty',
            label: 'Specialty',
            type: 'select',
            options: [
              'General Practice',
              'Internal Medicine',
              'Cardiology',
              'Dermatology',
              'Emergency Medicine',
              'Family Medicine',
              'Neurology',
              'Obstetrics & Gynecology',
              'Oncology',
              'Ophthalmology',
              'Orthopedics',
              'Pediatrics',
              'Psychiatry',
              'Radiology',
              'Surgery',
              'Urology',
              'Anesthesiology',
              'Pathology',
              'Other',
            ],
            required: true,
          },
          { key: 'years_experience', label: 'Years of Experience', type: 'number', required: false },
          { key: 'hospital_affiliation', label: 'Hospital Affiliation', type: 'text', required: false },
        ],
        shift_fields: [
          {
            key: 'facility_type',
            label: 'Facility Type',
            type: 'select',
            options: ['Hospital', 'Clinic', 'Urgent Care', 'Private Practice', 'Telehealth', 'Other'],
            required: true,
          },
          { key: 'department', label: 'Department', type: 'text', required: false },
          {
            key: 'required_specialty',
            label: 'Required Specialty',
            type: 'select',
            options: [
              'Any',
              'General Practice',
              'Internal Medicine',
              'Cardiology',
              'Emergency Medicine',
              'Family Medicine',
              'Pediatrics',
              'Surgery',
              'Other',
            ],
            required: false,
          },
        ],
      })
    );

    insertCategory.run(
      'nurses',
      'Nurses',
      'Registered nurses, nurse practitioners, and nursing specialists looking for shift coverage opportunities.',
      '👩‍⚕️',
      JSON.stringify({
        profile_fields: [
          { key: 'license_number', label: 'Nursing License #', type: 'text', required: true },
          {
            key: 'certification',
            label: 'Certification',
            type: 'select',
            options: ['RN', 'LPN', 'NP', 'CNS', 'CRNA', 'CNM', 'Other'],
            required: true,
          },
          { key: 'years_experience', label: 'Years of Experience', type: 'number', required: false },
        ],
        shift_fields: [
          {
            key: 'facility_type',
            label: 'Facility Type',
            type: 'select',
            options: ['Hospital', 'Clinic', 'Nursing Home', 'Home Care', 'Other'],
            required: true,
          },
          { key: 'unit', label: 'Unit/Ward', type: 'text', required: false },
        ],
      })
    );

    insertCategory.run(
      'lawyers',
      'Lawyers',
      'Legal professionals seeking temporary coverage for court appearances, consultations, and case management.',
      '⚖️',
      JSON.stringify({
        profile_fields: [
          { key: 'bar_number', label: 'Bar Number', type: 'text', required: true },
          {
            key: 'practice_area',
            label: 'Practice Area',
            type: 'select',
            options: [
              'Corporate Law',
              'Criminal Law',
              'Family Law',
              'Immigration',
              'Intellectual Property',
              'Litigation',
              'Real Estate',
              'Tax Law',
              'Other',
            ],
            required: true,
          },
          { key: 'years_experience', label: 'Years of Experience', type: 'number', required: false },
        ],
        shift_fields: [
          {
            key: 'engagement_type',
            label: 'Engagement Type',
            type: 'select',
            options: ['Court Appearance', 'Consultation', 'Document Review', 'Deposition', 'Mediation', 'Other'],
            required: true,
          },
          { key: 'court_name', label: 'Court Name', type: 'text', required: false },
        ],
      })
    );
  }
}

module.exports = { runMigrations };
