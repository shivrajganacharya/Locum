'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import DynamicForm from '@/components/DynamicForm';

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', phone: '', category_id: '', profile_data: {} });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => {});
  }, []);

  const selectedCategory = categories.find(c => c.id === Number(form.category_id));
  const profileFields = selectedCategory?.fields_schema?.profile_fields || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) { if (!form.category_id) { toast.error('Select a category'); return; } setStep(2); return; }
    if (step === 2) { if (!form.email || !form.password || !form.full_name) { toast.error('Fill all required fields'); return; } if (profileFields.length > 0) { setStep(3); return; } }
    setLoading(true);
    try {
      await register({ ...form, category_id: Number(form.category_id) });
      toast.success('Account created! Welcome to Locum.');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="glass-card auth-card animate-fade" style={{ maxWidth: '520px' }}>
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join the professional shift marketplace</p>
        <div className="steps-indicator">
          <div className={`step-dot ${step >= 1 ? (step > 1 ? 'completed' : 'active') : ''}`} />
          <div className={`step-dot ${step >= 2 ? (step > 2 ? 'completed' : 'active') : ''}`} />
          {profileFields.length > 0 && <div className={`step-dot ${step >= 3 ? 'active' : ''}`} />}
        </div>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div>
              <p style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Select your profession:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {categories.map(cat => (
                  <label key={cat.id} className="glass-card" style={{
                    display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', padding: '16px',
                    borderColor: Number(form.category_id) === cat.id ? 'var(--accent)' : undefined,
                    background: Number(form.category_id) === cat.id ? 'rgba(108,92,231,0.08)' : undefined,
                  }}>
                    <input type="radio" name="category" value={cat.id} checked={Number(form.category_id) === cat.id}
                      onChange={() => setForm(f => ({ ...f, category_id: String(cat.id), profile_data: {} }))} style={{ display: 'none' }} />
                    <span style={{ fontSize: '2rem' }}>{cat.icon}</span>
                    <div>
                      <div style={{ fontWeight: 600 }}>{cat.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cat.description?.slice(0, 80)}...</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Dr. Jane Smith" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@hospital.com" required />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" required minLength={6} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1 (555) 123-4567" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <p style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {selectedCategory?.name} specific information:
              </p>
              <DynamicForm fields={profileFields} values={form.profile_data} onChange={pd => setForm(f => ({ ...f, profile_data: pd }))} />
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            {step > 1 && <button type="button" className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>Back</button>}
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? 'Creating...' : step < (profileFields.length > 0 ? 3 : 2) ? 'Continue' : 'Create Account'}
            </button>
          </div>
        </form>
        <div className="auth-footer">Already have an account? <Link href="/login">Sign in</Link></div>
      </div>
    </div>
  );
}
