'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import DynamicForm from '@/components/DynamicForm';

export default function NewShiftPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', location: '', start_time: '', end_time: '',
    hourly_rate: '', urgency: 'medium', shift_data: {},
  });

  useEffect(() => {
    if (!user) return;
    fetch('/api/categories').then(r => r.json()).then(d => {
      const cat = (d.categories || []).find(c => c.id === user.category_id);
      if (cat) setCategory(cat);
    }).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  if (authLoading || !user) return <div className="loading-page"><div className="spinner" /></div>;

  const shiftFields = category?.fields_schema?.shift_fields || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/shifts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, hourly_rate: form.hourly_rate ? Number(form.hourly_rate) : null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Shift posted successfully!');
      router.push(`/shifts/${data.id}`);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="container" style={{ maxWidth: '700px', margin: '0 auto', padding: '40px 24px 60px' }}>
      <h1 className="section-title animate-fade">Post a Shift</h1>
      <p className="section-subtitle">Create a shift replacement request for others to apply to.</p>

      <form onSubmit={handleSubmit} className="animate-fade">
        <div className="glass-card" style={{ marginBottom: '20px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '20px' }}>Shift Details</h3>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Emergency Room Coverage Needed" required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Describe the shift requirements, responsibilities..." />
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Memorial Hospital, New York" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input type="datetime-local" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input type="datetime-local" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Hourly Rate ($)</label>
              <input type="number" step="0.01" value={form.hourly_rate} onChange={e => setForm(f => ({ ...f, hourly_rate: e.target.value }))} placeholder="150.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Urgency</label>
              <select value={form.urgency} onChange={e => setForm(f => ({ ...f, urgency: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
        </div>

        {shiftFields.length > 0 && (
          <div className="glass-card" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '20px' }}>{category?.name} Details</h3>
            <DynamicForm fields={shiftFields} values={form.shift_data} onChange={sd => setForm(f => ({ ...f, shift_data: sd }))} />
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}>
          {loading ? 'Posting...' : 'Post Shift'}
        </button>
      </form>
    </div>
  );
}
