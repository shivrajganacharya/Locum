'use client';
import { useState, useEffect, use } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import Modal from '@/components/Modal';
import Link from 'next/link';

function fmt(d) { return new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function duration(s, e) {
  const diff = (new Date(e) - new Date(s)) / 3600000;
  return diff < 1 ? `${Math.round(diff * 60)}min` : `${diff.toFixed(1)}hrs`;
}

export default function ShiftDetailPage({ params }) {
  const { id } = use(params);
  const { user } = useAuth();
  const toast = useToast();
  const [shift, setShift] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyModal, setApplyModal] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchShift = () => {
    fetch(`/api/shifts/${id}`).then(r => r.json()).then(d => { setShift(d.shift); setLoading(false); }).catch(() => setLoading(false));
  };
  const fetchApps = () => {
    if (!user) return;
    fetch(`/api/shifts/${id}/applications`).then(r => { if (r.ok) return r.json(); throw ''; }).then(d => setApplications(d.applications || [])).catch(() => {});
  };

  useEffect(() => { fetchShift(); }, [id]);
  useEffect(() => { if (shift?.is_owner) fetchApps(); }, [shift?.is_owner]);

  const handleApply = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/shifts/${id}/applications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cover_note: coverNote }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Application submitted!');
      setApplyModal(false);
      setCoverNote('');
      fetchShift();
    } catch (err) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  const handleAppAction = async (appId, status) => {
    try {
      const res = await fetch(`/api/applications/${appId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      toast.success(`Application ${status}`);
      fetchShift(); fetchApps();
    } catch (err) { toast.error(err.message); }
  };

  const handleCancel = async () => {
    if (!confirm('Cancel this shift?')) return;
    try {
      const res = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Shift cancelled');
      fetchShift();
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!shift) return <div className="container" style={{ padding: '60px 0' }}><div className="empty-state"><div className="empty-icon">🔍</div><div className="empty-title">Shift not found</div><Link href="/shifts" className="btn btn-secondary" style={{ marginTop: '16px' }}>Browse Shifts</Link></div></div>;

  const shiftData = shift.shift_data || {};
  const shiftFields = shift.fields_schema?.shift_fields || [];

  return (
    <div className="container shift-detail animate-fade">
      <Link href="/shifts" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px' }}>← Back to shifts</Link>

      <div className="shift-detail-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
              <span className={`badge badge-${shift.urgency}`}>{shift.urgency}</span>
              <span className={`badge badge-${shift.status}`}>{shift.status}</span>
            </div>
            <h1 className="shift-detail-title">{shift.title}</h1>
            <div style={{ display: 'flex', gap: '16px', color: 'var(--text-secondary)', fontSize: '0.9rem', flexWrap: 'wrap' }}>
              <span>Posted by {shift.poster_name}</span>
              <span>{shift.category_icon} {shift.category_name}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {shift.is_owner && shift.status === 'open' && (
              <button className="btn btn-danger btn-sm" onClick={handleCancel}>Cancel Shift</button>
            )}
            {user && !shift.is_owner && shift.status === 'open' && !shift.has_applied && (
              <button className="btn btn-primary" onClick={() => setApplyModal(true)}>Apply Now</button>
            )}
            {shift.has_applied && (
              <span className={`badge badge-${shift.user_application?.status}`} style={{ fontSize: '0.85rem', padding: '8px 16px' }}>
                {shift.user_application?.status === 'pending' ? '⏳ Applied' : shift.user_application?.status}
              </span>
            )}
            {!user && shift.status === 'open' && (
              <Link href="/login" className="btn btn-primary">Sign in to Apply</Link>
            )}
          </div>
        </div>
      </div>

      <div className="shift-detail-grid">
        <div className="detail-item"><div className="detail-item-label">Location</div><div className="detail-item-value">📍 {shift.location || 'Not specified'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Rate</div><div className="detail-item-value" style={{ color: 'var(--success)' }}>{shift.hourly_rate ? `$${shift.hourly_rate}/hr` : 'TBD'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Start</div><div className="detail-item-value">📅 {fmt(shift.start_time)}</div></div>
        <div className="detail-item"><div className="detail-item-label">End</div><div className="detail-item-value">📅 {fmt(shift.end_time)}</div></div>
        <div className="detail-item"><div className="detail-item-label">Duration</div><div className="detail-item-value">⏱ {duration(shift.start_time, shift.end_time)}</div></div>
        <div className="detail-item"><div className="detail-item-label">Applicants</div><div className="detail-item-value">👥 {shift.application_count}</div></div>
        {shiftFields.map(f => shiftData[f.key] ? (
          <div className="detail-item" key={f.key}><div className="detail-item-label">{f.label}</div><div className="detail-item-value">{shiftData[f.key]}</div></div>
        ) : null)}
      </div>

      {shift.description && (
        <div className="glass-card" style={{ marginTop: '24px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '12px' }}>Description</h3>
          <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{shift.description}</p>
        </div>
      )}

      {shift.is_owner && (
        <div style={{ marginTop: '32px' }}>
          <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Applications ({applications.length})</h3>
          {applications.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px' }}><div className="empty-icon">📬</div><div className="empty-title">No applications yet</div></div>
          ) : (
            <div className="applications-list">
              {applications.map(app => (
                <div key={app.id} className="glass-card application-card">
                  <div className="avatar-btn">{app.full_name?.charAt(0)}</div>
                  <div className="applicant-info">
                    <div className="applicant-name">{app.full_name}</div>
                    <div className="applicant-detail">{app.email} · {app.category_name}</div>
                    {app.profile_data?.specialty && <div className="applicant-detail">Specialty: {app.profile_data.specialty}</div>}
                    {app.cover_note && <div style={{ marginTop: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>&ldquo;{app.cover_note}&rdquo;</div>}
                  </div>
                  <span className={`badge badge-${app.status}`}>{app.status}</span>
                  {app.status === 'pending' && (
                    <div className="application-actions">
                      <button className="btn btn-success btn-sm" onClick={() => handleAppAction(app.id, 'accepted')}>Accept</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleAppAction(app.id, 'rejected')}>Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal isOpen={applyModal} onClose={() => setApplyModal(false)} title="Apply for this Shift">
        <div className="form-group">
          <label className="form-label">Cover Note (optional)</label>
          <textarea value={coverNote} onChange={e => setCoverNote(e.target.value)} rows={4} placeholder="Tell them why you're a great fit..." />
        </div>
        <button className="btn btn-primary btn-full" onClick={handleApply} disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Application'}
        </button>
      </Modal>
    </div>
  );
}
