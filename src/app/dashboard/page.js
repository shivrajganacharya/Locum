'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

function fmt(d) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

export default function DashboardPage() {
  return <Suspense fallback={<div className="loading-page"><div className="spinner" /></div>}><DashboardInner /></Suspense>;
}

function DashboardInner() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'shifts');
  const [data, setData] = useState({ shifts: [], applications: [], stats: {} });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/dashboard').then(r => r.json()).then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
    fetch('/api/notifications').then(r => r.json()).then(d => setNotifications(d.notifications || [])).catch(() => {});
  }, [user]);

  const markAllRead = async () => {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mark_all_read: true }) });
    setNotifications(n => n.map(x => ({ ...x, is_read: 1 })));
    toast.success('All marked as read');
  };

  if (authLoading || !user || loading) return <div className="loading-page"><div className="spinner" /></div>;
  const { shifts, applications, stats } = data;

  return (
    <div className="container" style={{ paddingBottom: '60px' }}>
      <div className="dashboard-header animate-fade">
        <h1 className="dashboard-title">Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Welcome back, {user.full_name}</p>
      </div>

      <div className="dashboard-stats">
        <div className="glass-card dashboard-stat"><div className="dashboard-stat-value">{stats.total_shifts || 0}</div><div className="dashboard-stat-label">My Shifts</div></div>
        <div className="glass-card dashboard-stat"><div className="dashboard-stat-value">{stats.open_shifts || 0}</div><div className="dashboard-stat-label">Open</div></div>
        <div className="glass-card dashboard-stat"><div className="dashboard-stat-value">{stats.total_applications || 0}</div><div className="dashboard-stat-label">Applications Sent</div></div>
        <div className="glass-card dashboard-stat"><div className="dashboard-stat-value">{stats.accepted_applications || 0}</div><div className="dashboard-stat-label">Accepted</div></div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'shifts' ? 'active' : ''}`} onClick={() => setTab('shifts')}>My Shifts</button>
        <button className={`tab ${tab === 'applications' ? 'active' : ''}`} onClick={() => setTab('applications')}>My Applications</button>
        <button className={`tab ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
          Notifications {notifications.filter(n => !n.is_read).length > 0 && `(${notifications.filter(n => !n.is_read).length})`}
        </button>
      </div>

      {tab === 'shifts' && (
        <div>
          {shifts.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-title">No shifts posted yet</div>
              <Link href="/shifts/new" className="btn btn-primary" style={{ marginTop: '16px' }}>Post Your First Shift</Link></div>
          ) : (
            <div className="shifts-grid">
              {shifts.map(s => (
                <Link key={s.id} href={`/shifts/${s.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="glass-card shift-card">
                    <div className="shift-header"><div className="shift-title">{s.title}</div><span className={`badge badge-${s.status}`}>{s.status}</span></div>
                    <div className="shift-meta">
                      <span className="shift-meta-item">📍 {s.location || 'Remote'}</span>
                      <span className="shift-meta-item">📅 {fmt(s.start_time)}</span>
                    </div>
                    <div className="shift-footer">
                      <span className="shift-rate">{s.hourly_rate ? `$${s.hourly_rate}/hr` : 'TBD'}</span>
                      <span className="shift-apps">👥 {s.application_count} applicant{s.application_count !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div>
          {applications.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📬</div><div className="empty-title">No applications yet</div>
              <Link href="/shifts" className="btn btn-primary" style={{ marginTop: '16px' }}>Browse Shifts</Link></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {applications.map(a => (
                <Link key={a.id} href={`/shifts/${a.shift_id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px' }}>
                    <span style={{ fontSize: '1.5rem' }}>{a.category_icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{a.shift_title}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>by {a.poster_name} · {fmt(a.start_time)}</div>
                    </div>
                    <span className={`badge badge-${a.status}`}>{a.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div>
          {notifications.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
              <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
            </div>
          )}
          {notifications.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">🔔</div><div className="empty-title">No notifications</div></div>
          ) : (
            <div className="notif-list">
              {notifications.map(n => (
                <Link key={n.id} href={n.link || '#'} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={`notif-item ${!n.is_read ? 'unread' : ''}`}>
                    <div className={`notif-dot ${n.is_read ? 'read' : ''}`} />
                    <div className="notif-message">{n.message}</div>
                    <div className="notif-time">{timeAgo(n.created_at)}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
