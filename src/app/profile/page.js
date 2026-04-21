'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import DynamicForm from '@/components/DynamicForm';

export default function ProfilePage() {
  const { user, loading: authLoading, refetch } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ full_name: '', phone: '', profile_data: {} });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/profile').then(r => r.json()).then(d => {
      setProfile(d.profile);
      setForm({ full_name: d.profile.full_name || '', phone: d.profile.phone || '', profile_data: d.profile.profile_data || {} });
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Profile updated!');
      refetch();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  if (authLoading || !user || loading) return <div className="loading-page"><div className="spinner" /></div>;
  const profileFields = profile?.fields_schema?.profile_fields || [];

  return (
    <div className="container" style={{ maxWidth: '700px', margin: '0 auto', padding: '40px 24px 60px' }}>
      <div className="profile-header animate-fade">
        <div className="profile-avatar-lg">{user.full_name?.charAt(0)?.toUpperCase()}</div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{user.full_name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{user.email}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{profile?.category_name} · Joined {new Date(profile?.created_at).toLocaleDateString()}</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="glass-card animate-fade" style={{ marginBottom: '20px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '20px' }}>Basic Information</h3>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input value={profile?.email || ''} disabled style={{ opacity: 0.6 }} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1 (555) 123-4567" />
          </div>
        </div>

        {profileFields.length > 0 && (
          <div className="glass-card animate-fade" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '20px' }}>{profile?.category_name} Information</h3>
            <DynamicForm fields={profileFields} values={form.profile_data} onChange={pd => setForm(f => ({ ...f, profile_data: pd }))} />
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
