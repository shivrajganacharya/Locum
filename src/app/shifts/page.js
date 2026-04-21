'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ShiftsPage() {
  return <Suspense fallback={<div className="loading-page"><div className="spinner" /></div>}><ShiftsInner /></Suspense>;
}

function ShiftsInner() {
  const searchParams = useSearchParams();
  const [shifts, setShifts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    urgency: '', search: '', page: 1,
  });

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.category) params.set('category', filters.category);
    if (filters.urgency) params.set('urgency', filters.urgency);
    if (filters.search) params.set('search', filters.search);
    params.set('page', filters.page);
    fetch(`/api/shifts?${params}`).then(r => r.json()).then(data => {
      setShifts(data.shifts || []);
      setPagination(data.pagination || { page: 1, pages: 1 });
    }).catch(() => {}).finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '60px' }}>
      <div className="animate-fade">
        <h1 className="section-title">Browse Shifts</h1>
        <p className="section-subtitle">Find open shift opportunities in your field</p>
      </div>

      <div className="filter-bar">
        <input className="search-input" placeholder="🔍 Search shifts..." value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
        <select value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value, page: 1 }))}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.slug}>{c.icon} {c.name}</option>)}
        </select>
        <select value={filters.urgency} onChange={e => setFilters(f => ({ ...f, urgency: e.target.value, page: 1 }))}>
          <option value="">All Urgency</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {loading ? (
        <div className="loading-page"><div className="spinner" /></div>
      ) : shifts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <div className="empty-title">No shifts found</div>
          <div className="empty-desc">Try adjusting your filters or check back later.</div>
        </div>
      ) : (
        <>
          <div className="shifts-grid">
            {shifts.map(shift => (
              <Link key={shift.id} href={`/shifts/${shift.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="glass-card shift-card animate-fade">
                  <div className="shift-header">
                    <div className="shift-title">{shift.title}</div>
                    <span className={`badge badge-${shift.urgency}`}>{shift.urgency}</span>
                  </div>
                  <div className="shift-meta">
                    <span className="shift-meta-item">📍 {shift.location || 'Remote'}</span>
                    <span className="shift-meta-item">📅 {formatDate(shift.start_time)}</span>
                    <span className="shift-meta-item">{shift.category_icon} {shift.category_name}</span>
                  </div>
                  {shift.description && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {shift.description}
                    </p>
                  )}
                  <div className="shift-footer">
                    <span className="shift-rate">{shift.hourly_rate ? `$${shift.hourly_rate}/hr` : 'Rate TBD'}</span>
                    <span className="shift-apps">{shift.application_count} applicant{shift.application_count !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="pagination">
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${p === pagination.page ? 'active' : ''}`}
                  onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
