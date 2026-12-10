import { useState } from 'react';
import { Upload, FileText, Trash2, Save, ExternalLink } from 'lucide-react';
import api, { API_BASE_URL, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'AIDS', 'OTHER'];

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    rollNumber: user?.rollNumber || '',
    branch: user?.branch || 'CSE',
    batchYear: user?.batchYear || 2026,
    cgpa: user?.cgpa ?? 0,
    activeBacklogs: user?.activeBacklogs ?? 0,
    phone: user?.phone || '',
    skills: (user?.skills || []).join(', '),
    linkedinUrl: user?.linkedinUrl || '',
    githubUrl: user?.githubUrl || ''
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        batchYear: Number(form.batchYear),
        cgpa: Number(form.cgpa),
        activeBacklogs: Number(form.activeBacklogs),
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      };
      await api.patch('/auth/profile', payload);
      await refreshUser();
      setMessage('Academic profile updated successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a PDF file first.');
      return;
    }
    setError('');
    setMessage('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      await api.post('/profile/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await refreshUser();
      setSelectedFile(null);
      setMessage('Resume PDF uploaded via Multer and saved successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Resume upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleResumeDelete = async () => {
    setError('');
    setMessage('');
    try {
      await api.delete('/profile/resume');
      await refreshUser();
      setMessage('Resume deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete resume'));
    }
  };

  const handleViewResume = async () => {
    try {
      const response = await api.get('/profile/resume', { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to open resume PDF'));
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Resume Vault</h1>
          <p className="page-subtitle">
            Keep your academic metrics accurate for automatic drive eligibility checks.
          </p>
        </div>
        {user?.isPlaced && (
          <span className="badge badge-success" style={{ fontSize: '0.9rem', padding: '8px 14px' }}>
            Placed at {user.placedCompany}
          </span>
        )}
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 16 }}>Academic & Contact Details</h2>
          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            {user?.role === 'student' && (
              <>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Roll Number</label>
                    <input
                      className="input"
                      value={form.rollNumber}
                      onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Branch</label>
                    <select
                      className="select"
                      value={form.branch}
                      onChange={(e) => setForm({ ...form, branch: e.target.value })}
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
                      onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CGPA</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.cgpa}
                      onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Active Backlogs</label>
                    <input
                      type="number"
                      className="input"
                      value={form.activeBacklogs}
                      onChange={(e) => setForm({ ...form, activeBacklogs: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Skills (comma separated)</label>
              <input
                className="input"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="Node.js, Express, MongoDB, React"
              />
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">LinkedIn URL</label>
                <input
                  className="input"
                  value={form.linkedinUrl}
                  onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">GitHub URL</label>
                <input
                  className="input"
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Resume Upload (Multer PDF)</h2>
          <p className="page-subtitle" style={{ marginBottom: 18 }}>
            Upload a single PDF resume (max 2MB). Your uploaded resume is attached automatically when applying to drives.
          </p>

          {user?.resume?.filename ? (
            <div
              style={{
                background: 'var(--surface-alt)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 14,
                marginBottom: 18
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <FileText size={22} color="var(--primary)" />
                <div>
                  <div style={{ fontWeight: 600 }}>{user.resume.originalName}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {(user.resume.size / 1024).toFixed(1)} KB • Uploaded{' '}
                    {new Date(user.resume.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleViewResume}>
                  <ExternalLink size={14} />
                  View PDF
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleResumeDelete}>
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="alert alert-error" style={{ background: '#fff7ed', color: '#9a3412', borderColor: '#fed7aa' }}>
              No resume uploaded yet. Students must upload a PDF resume before applying to drives.
            </div>
          )}

          <form onSubmit={handleResumeUpload}>
            <div className="form-group">
              <label className="form-label">Select Resume (.pdf only, max 2MB)</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="input"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              <Upload size={16} />
              {uploading ? 'Uploading...' : user?.resume?.filename ? 'Replace Resume PDF' : 'Upload Resume PDF'}
            </button>
          </form>

          <p style={{ marginTop: 14, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Endpoint: <code>POST {API_BASE_URL}/profile/resume</code>
          </p>
        </div>
      </div>
    </div>
  );
}
