import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'AIDS', 'OTHER'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    rollNumber: '',
    branch: 'CSE',
    batchYear: 2026,
    cgpa: 8.0,
    activeBacklogs: 0
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        batchYear: Number(form.batchYear),
        cgpa: Number(form.cgpa),
        activeBacklogs: Number(form.activeBacklogs)
      };
      const user = await register(payload);
      navigate(user.role === 'admin' ? '/analytics' : '/profile');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card" style={{ maxWidth: 520 }}>
        <h1 className="page-title" style={{ marginBottom: 6 }}>
          Create Account
        </h1>
        <p className="page-subtitle" style={{ marginBottom: 20 }}>
          Join Campus Placement Helper to apply for drives and track interviews.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Sneha Kulkarni"
              required
            />
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="sneha@campus.edu"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="select"
                value={form.role}
                onChange={(e) => updateField('role', e.target.value)}
              >
                <option value="student">Student</option>
                <option value="admin">TPO / Placement Admin</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password (min 6 chars)</label>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              minLength={6}
              required
            />
          </div>

          {form.role === 'student' && (
            <>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Roll Number</label>
                  <input
                    className="input"
                    value={form.rollNumber}
                    onChange={(e) => updateField('rollNumber', e.target.value)}
                    placeholder="22CSE045"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <select
                    className="select"
                    value={form.branch}
                    onChange={(e) => updateField('branch', e.target.value)}
                  >
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-3" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Batch Year</label>
                  <input
                    type="number"
                    className="input"
                    value={form.batchYear}
                    onChange={(e) => updateField('batchYear', e.target.value)}
                    min={2020}
                    max={2035}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={form.cgpa}
                    onChange={(e) => updateField('cgpa', e.target.value)}
                    min={0}
                    max={10}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Backlogs</label>
                  <input
                    type="number"
                    className="input"
                    value={form.activeBacklogs}
                    onChange={(e) => updateField('activeBacklogs', e.target.value)}
                    min={0}
                    max={20}
                  />
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
