const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'locum.db');
const db = new Database(DB_PATH);

const doctors = db.prepare("SELECT id FROM categories WHERE slug = 'doctors'").get();
const hash = bcrypt.hashSync('password123', 10);

// Create 3 doctors
const users = [
  {
    email: 'sarah@hospital.com',
    name: 'Dr. Sarah Johnson',
    phone: '+1 555-0101',
    profile: { license_number: 'MD-12345', specialty: 'Cardiology', years_experience: 12, hospital_affiliation: 'Memorial General Hospital' },
  },
  {
    email: 'john@clinic.com',
    name: 'Dr. John Miller',
    phone: '+1 555-0202',
    profile: { license_number: 'MD-67890', specialty: 'Emergency Medicine', years_experience: 8, hospital_affiliation: 'City Medical Center' },
  },
  {
    email: 'priya@medical.com',
    name: 'Dr. Priya Patel',
    phone: '+1 555-0303',
    profile: { license_number: 'MD-54321', specialty: 'Pediatrics', years_experience: 6, hospital_affiliation: "Children's Hospital" },
  },
];

const insertUser = db.prepare(
  'INSERT OR IGNORE INTO users (email, password_hash, full_name, phone, category_id, profile_data) VALUES (?, ?, ?, ?, ?, ?)'
);

const userIds = {};
for (const u of users) {
  insertUser.run(u.email, hash, u.name, u.phone, doctors.id, JSON.stringify(u.profile));
  const row = db.prepare('SELECT id FROM users WHERE email = ?').get(u.email);
  userIds[u.email] = row.id;
  console.log(`✓ Created: ${u.name} (${u.email}) → ID ${row.id}`);
}

// Create 5 shifts — 3 by Sarah, 2 by John
const shifts = [
  {
    poster: 'sarah@hospital.com',
    title: 'Emergency Room Coverage - Weekend',
    description: 'Looking for an experienced ER physician to cover a 12-hour weekend shift. Must be comfortable with trauma cases and high-volume patient flow.',
    location: 'Memorial General Hospital, New York, NY',
    start_time: '2026-04-25T08:00:00',
    end_time: '2026-04-25T20:00:00',
    hourly_rate: 175,
    urgency: 'high',
    shift_data: { facility_type: 'Hospital', department: 'Emergency Room', required_specialty: 'Emergency Medicine' },
  },
  {
    poster: 'sarah@hospital.com',
    title: 'Night Shift - ICU Coverage',
    description: 'Seeking ICU-experienced physician for overnight coverage. Critical care certification preferred. Will be managing 8-10 patients.',
    location: 'Memorial General Hospital, New York, NY',
    start_time: '2026-04-26T20:00:00',
    end_time: '2026-04-27T08:00:00',
    hourly_rate: 200,
    urgency: 'critical',
    shift_data: { facility_type: 'Hospital', department: 'ICU', required_specialty: 'Internal Medicine' },
  },
  {
    poster: 'sarah@hospital.com',
    title: 'Cardiology Outpatient Clinic',
    description: 'Covering outpatient cardiology consultations. Echo reading experience required. Approx 15-20 patients.',
    location: 'HeartCare Clinic, Manhattan, NY',
    start_time: '2026-04-29T09:00:00',
    end_time: '2026-04-29T17:00:00',
    hourly_rate: 150,
    urgency: 'low',
    shift_data: { facility_type: 'Clinic', department: 'Cardiology', required_specialty: 'Cardiology' },
  },
  {
    poster: 'john@clinic.com',
    title: 'Pediatrics On-Call Shift',
    description: 'On-call pediatrician needed for weekend hospital coverage. Experience with neonatal care is a plus. Must hold active pediatrics board certification.',
    location: "Children's Hospital, San Francisco, CA",
    start_time: '2026-04-26T06:00:00',
    end_time: '2026-04-26T18:00:00',
    hourly_rate: 160,
    urgency: 'medium',
    shift_data: { facility_type: 'Hospital', department: 'Pediatrics', required_specialty: 'Pediatrics' },
  },
  {
    poster: 'john@clinic.com',
    title: 'Urgent Care - Evening Shift',
    description: 'Family medicine or EM physician needed for busy urgent care center. Walk-in patients, minor procedures, suturing.',
    location: 'QuickCare Urgent Center, Boston, MA',
    start_time: '2026-04-28T14:00:00',
    end_time: '2026-04-28T22:00:00',
    hourly_rate: 130,
    urgency: 'medium',
    shift_data: { facility_type: 'Urgent Care', department: 'General', required_specialty: 'Any' },
  },
];

const insertShift = db.prepare(
  `INSERT INTO shifts (poster_id, category_id, title, description, location, start_time, end_time, hourly_rate, urgency, shift_data)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);

for (const s of shifts) {
  insertShift.run(userIds[s.poster], doctors.id, s.title, s.description, s.location, s.start_time, s.end_time, s.hourly_rate, s.urgency, JSON.stringify(s.shift_data));
  console.log(`✓ Shift: "${s.title}" by ${s.poster}`);
}

console.log('\n🎉 Demo data seeded successfully!\n');
console.log('Login Details:');
console.log('─'.repeat(50));
for (const u of users) {
  console.log(`  ${u.name}`);
  console.log(`  Email:    ${u.email}`);
  console.log(`  Password: password123`);
  console.log('─'.repeat(50));
}

db.close();
