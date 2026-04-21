'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function HomePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [stats, setStats] = useState({ shifts: 0, pros: 0, categories: 0 });

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(data => {
      setCategories(data.categories || []);
      const totalPros = (data.categories || []).reduce((s, c) => s + (c.professionals || 0), 0);
      const totalShifts = (data.categories || []).reduce((s, c) => s + (c.open_shifts || 0), 0);
      setStats({ shifts: totalShifts, pros: totalPros, categories: (data.categories || []).length });
    }).catch(() => {});
    fetch('/api/shifts?limit=6').then(r => r.json()).then(data => {
      setShifts(data.shifts || []);
    }).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content animate-slide">
          <h1>
            Find Your Next <span className="gradient-text">Shift Coverage</span> Instantly
          </h1>
          <p>
            The marketplace where professionals post shift-replacement requests and qualified peers step in. Starting with healthcare — expanding everywhere.
          </p>
          <div className="hero-actions">
            {user ? (
              <>
                <Link href="/shifts" className="btn btn-primary btn-lg">Browse Shifts</Link>
                <Link href="/shifts/new" className="btn btn-secondary btn-lg">Post a Shift</Link>
              </>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary btn-lg">Get Started Free</Link>
                <Link href="/shifts" className="btn btn-secondary btn-lg">Browse Shifts</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="container">
        <div className="stats-bar">
          <div className="stat-item glass-card">
            <div className="stat-value">{stats.shifts}</div>
            <div className="stat-label">Open Shifts</div>
          </div>
          <div className="stat-item glass-card">
            <div className="stat-value">{stats.pros}</div>
            <div className="stat-label">Professionals</div>
          </div>
          <div className="stat-item glass-card">
            <div className="stat-value">{stats.categories}</div>
            <div className="stat-label">Categories</div>
          </div>
          <div className="stat-item glass-card">
            <div className="stat-value">24/7</div>
            <div className="stat-label">Availability</div>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">Professional Categories</h2>
        <p className="section-subtitle">Browse shifts by profession. More categories coming soon.</p>
        <div className="categories-grid">
          {categories.map(cat => (
            <Link key={cat.id} href={`/shifts?category=${cat.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="glass-card category-card">
                <div className="category-icon">{cat.icon}</div>
                <div className="category-name">{cat.name}</div>
                <div className="category-desc">{cat.description}</div>
                <div className="category-stats">
                  <span>{cat.open_shifts || 0} open shifts</span>
                  <span>{cat.professionals || 0} professionals</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {shifts.length > 0 && (
        <section className="container section">
          <h2 className="section-title">Latest Open Shifts</h2>
          <p className="section-subtitle">Recently posted shift opportunities</p>
          <div className="shifts-grid">
            {shifts.map(shift => (
              <Link key={shift.id} href={`/shifts/${shift.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="glass-card shift-card">
                  <div className="shift-header">
                    <div className="shift-title">{shift.title}</div>
                    <span className={`badge badge-${shift.urgency}`}>{shift.urgency}</span>
                  </div>
                  <div className="shift-meta">
                    <span className="shift-meta-item">📍 {shift.location || 'Remote'}</span>
                    <span className="shift-meta-item">📅 {formatDate(shift.start_time)}</span>
                    <span className="shift-meta-item">{shift.category_icon} {shift.category_name}</span>
                  </div>
                  <div className="shift-footer">
                    <span className="shift-rate">{shift.hourly_rate ? `$${shift.hourly_rate}/hr` : 'Rate TBD'}</span>
                    <span className="shift-apps">{shift.application_count} applicant{shift.application_count !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '32px' }}>
            <Link href="/shifts" className="btn btn-secondary">View All Shifts →</Link>
          </div>
        </section>
      )}

      <section className="container section" style={{ paddingBottom: '100px' }}>
        <div className="glass-card" style={{ textAlign: 'center', padding: '60px 40px' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '12px' }}>Ready to Get Started?</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', maxWidth: '500px', margin: '0 auto 32px' }}>
            Join the growing network of professionals finding and covering shifts effortlessly.
          </p>
          <div className="hero-actions">
            <Link href="/register" className="btn btn-primary btn-lg">Create Account</Link>
            <Link href="/shifts" className="btn btn-secondary btn-lg">Browse Shifts</Link>
          </div>
        </div>
      </section>
    </>
  );
}
