import { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  MapPin,
  Calendar,
  FileText,
  CheckCircle2,
  AlertCircle,
  Users,
  Trash2,
  ExternalLink
} from 'lucide-react';
import api, { API_BASE_URL, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ALL_BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'AIDS', 'OTHER'];

export default function DrivesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Apply modal
  const [applyModalDrive, setApplyModalDrive] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);

  // Create drive modal (Admin)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [jdFile, setJdFile] = useState(null);
  const [newDrive, setNewDrive] = useState({
    companyName: '',
    role: '',
    jobType: 'Full-Time',
    location: '',
    ctcLpa: 10,
    stipendPerMonth: 0,
    description: '',
    minCgpa: 7.0,
    maxBacklogs: 0,
    allowedBranches: ['CSE', 'IT', 'ECE', 'AIDS'],
    deadline: ''
  });

  // Applicants modal (Admin)
  const [applicantsModal, setApplicantsModal] = useState({ open: false, drive: null, list: [] });
  const [statusEdit, setStatusEdit] = useState({});

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (jobType) params.jobType = jobType;
      if (eligibleOnly) params.eligibleOnly = true;

      const { data } = await api.get('/drives', { params });
      setDrives(data.data.drives);
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to load placement drives') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, [jobType, eligibleOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDrives();
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplying(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/applications', {
        driveId: applyModalDrive._id,
        coverNote
      });
      setApplyModalDrive(null);
      setCoverNote('');
      setFeedback({ type: 'success', text: `Applied to ${applyModalDrive.companyName} successfully!` });
      fetchDrives();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Application failed') });
    } finally {
      setApplying(false);
    }
  };

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('companyName', newDrive.companyName);
      formData.append('role', newDrive.role);
      formData.append('jobType', newDrive.jobType);
      formData.append('location', newDrive.location);
      formData.append('ctcLpa', String(newDrive.ctcLpa));
      formData.append('stipendPerMonth', String(newDrive.stipendPerMonth || 0));
      formData.append('description', newDrive.description);
      formData.append('deadline', new Date(newDrive.deadline).toISOString());
      formData.append(
        'eligibility',
        JSON.stringify({
          minCgpa: Number(newDrive.minCgpa),
          maxBacklogs: Number(newDrive.maxBacklogs),
          allowedBranches: newDrive.allowedBranches,
          allowedBatches: [2026]
        })
      );
      if (jdFile) {
        formData.append('jdFile', jdFile);
      }

      await api.post('/drives', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setShowCreateModal(false);
      setJdFile(null);
      setFeedback({ type: 'success', text: 'New placement drive published!' });
      fetchDrives();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Could not create drive') });
    }
  };

  const handleDeleteDrive = async (driveId) => {
    if (!window.confirm('Delete this drive and all associated applications?')) return;
    try {
      await api.delete(`/drives/${driveId}`);
      setFeedback({ type: 'success', text: 'Drive deleted.' });
      fetchDrives();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Delete failed') });
    }
  };

  const openApplicantsModal = async (drive) => {
    try {
      const { data } = await api.get(`/applications/drive/${drive._id}`);
      const initialEdits = {};
      data.data.applications.forEach((app) => {
        initialEdits[app._id] = {
          status: app.status,
          adminRemarks: app.adminRemarks || '',
          roundName: app.interviewSchedule?.roundName || '',
          dateTime: app.interviewSchedule?.dateTime
            ? app.interviewSchedule.dateTime.slice(0, 16)
            : '',
          venueOrLink: app.interviewSchedule?.venueOrLink || ''
        };
      });
      setStatusEdit(initialEdits);
      setApplicantsModal({ open: true, drive, list: data.data.applications });
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to load applicants') });
    }
  };

  const handleUpdateApplicantStatus = async (applicationId) => {
    const edit = statusEdit[applicationId];
    try {
      await api.patch(`/applications/${applicationId}/status`, {
        status: edit.status,
        adminRemarks: edit.adminRemarks,
        interviewSchedule:
          edit.status === 'Interview Scheduled'
            ? {
                roundName: edit.roundName,
                dateTime: edit.dateTime ? new Date(edit.dateTime).toISOString() : undefined,
                venueOrLink: edit.venueOrLink
              }
            : undefined
      });
      setFeedback({ type: 'success', text: 'Applicant status updated!' });
      openApplicantsModal(applicantsModal.drive);
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to update status') });
    }
  };

  const handleViewStudentResume = async (studentId) => {
    try {
      const res = await api.get(`/profile/resume/${studentId}`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Resume not available') });
    }
  };

  const toggleBranch = (branch) => {
    setNewDrive((prev) => {
      const exists = prev.allowedBranches.includes(branch);
      return {
        ...prev,
        allowedBranches: exists
          ? prev.allowedBranches.filter((b) => b !== branch)
          : [...prev.allowedBranches, branch]
      };
    });
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Placement Drives</h1>
          <p className="page-subtitle">
            Browse campus opportunities with real-time CGPA, backlog, and branch eligibility checks.
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} />
            Post New Drive
          </button>
        )}
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form className="card toolbar" onSubmit={handleSearchSubmit}>
        <div style={{ flex: '1 1 240px', display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="Search company, role, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-outline">
            <Search size={16} />
            Search
          </button>
        </div>

        <select
          className="select"
          style={{ width: 190 }}
          value={jobType}
          onChange={(e) => setJobType(e.target.value)}
        >
          <option value="">All Job Types</option>
          <option value="Full-Time">Full-Time</option>
          <option value="Internship">Internship</option>
          <option value="Internship + PPO">Internship + PPO</option>
        </select>

        {!isAdmin && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => setEligibleOnly(e.target.checked)}
            />
            Eligible for me only
          </label>
        )}
      </form>

      {loading ? (
        <div className="card">Loading placement drives...</div>
      ) : drives.length === 0 ? (
        <div className="card">No drives match your filters.</div>
      ) : (
        <div className="grid-2">
          {drives.map((drive) => {
            const elig = drive.eligibilityCheck;
            return (
              <div key={drive._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{drive.companyName}</h2>
                    <div style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.95rem' }}>
                      {drive.role}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="badge badge-info">{drive.jobType}</span>
                    <span className={`badge ${drive.status === 'open' ? 'badge-success' : 'badge-neutral'}`}>
                      {drive.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} /> {drive.location}
                  </span>
                  <span>
                    <strong>CTC:</strong> {drive.ctcLpa} LPA
                    {drive.stipendPerMonth > 0 ? ` (${drive.stipendPerMonth}/mo stipend)` : ''}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} /> Deadline: {new Date(drive.deadline).toLocaleDateString()}
                  </span>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text)' }}>{drive.description}</p>

                <div className="chip-list">
                  <span className="badge badge-neutral">Min CGPA: {drive.eligibility?.minCgpa}</span>
                  <span className="badge badge-neutral">Max Backlogs: {drive.eligibility?.maxBacklogs}</span>
                  <span className="badge badge-neutral">
                    Branches: {(drive.eligibility?.allowedBranches || []).join(', ')}
                  </span>
                </div>

                {!isAdmin && elig && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      fontSize: '0.84rem',
                      background: elig.eligible ? 'var(--success-soft)' : 'var(--warning-soft)',
                      color: elig.eligible ? '#065f46' : '#92400e',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8
                    }}
                  >
                    {elig.eligible ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    <div>
                      {elig.eligible ? (
                        <strong>You meet all eligibility criteria</strong>
                      ) : (
                        <div>
                          <strong>Not Eligible:</strong> {elig.reasons.join('; ')}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    {drive.jdFile?.filename && (
                      <a
                        href={`${API_BASE_URL}/drives/${drive._id}/jd`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <FileText size={14} />
                        Download JD PDF
                      </a>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openApplicantsModal(drive)}
                        >
                          <Users size={14} />
                          Applicants
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteDrive(drive._id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : drive.hasApplied ? (
                      <span className="badge badge-primary" style={{ padding: '7px 12px' }}>
                        Applied • {drive.applicationStatus}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!elig?.eligible || drive.status !== 'open'}
                        onClick={() => setApplyModalDrive(drive)}
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Student Apply Modal */}
      {applyModalDrive && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 6 }}>
              Apply to {applyModalDrive.companyName}
            </h2>
            <p className="page-subtitle" style={{ marginBottom: 16 }}>
              Role: {applyModalDrive.role} • Resume attached: {user?.resume?.originalName || 'None'}
            </p>
            <form onSubmit={handleApplySubmit}>
              <div className="form-group">
                <label className="form-label">Cover Note (optional)</label>
                <textarea
                  className="textarea"
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Highlight relevant projects, internships, or skills..."
                />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setApplyModalDrive(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={applying}>
                  {applying ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Create Drive Modal */}
      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Create Placement Drive</h2>
            <form onSubmit={handleCreateDrive}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input
                    className="input"
                    value={newDrive.companyName}
                    onChange={(e) => setNewDrive({ ...newDrive, companyName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Role</label>
                  <input
                    className="input"
                    value={newDrive.role}
                    onChange={(e) => setNewDrive({ ...newDrive, role: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Job Type</label>
                  <select
                    className="select"
                    value={newDrive.jobType}
                    onChange={(e) => setNewDrive({ ...newDrive, jobType: e.target.value })}
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Internship + PPO">Internship + PPO</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    className="input"
                    value={newDrive.location}
                    onChange={(e) => setNewDrive({ ...newDrive, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CTC (LPA)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input"
                    value={newDrive.ctcLpa}
                    onChange={(e) => setNewDrive({ ...newDrive, ctcLpa: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid-3" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input"
                    value={newDrive.minCgpa}
                    onChange={(e) => setNewDrive({ ...newDrive, minCgpa: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Backlogs</label>
                  <input
                    type="number"
                    className="input"
                    value={newDrive.maxBacklogs}
                    onChange={(e) => setNewDrive({ ...newDrive, maxBacklogs: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input
                    type="date"
                    className="input"
                    value={newDrive.deadline}
                    onChange={(e) => setNewDrive({ ...newDrive, deadline: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Allowed Branches</label>
                <div className="chip-list">
                  {ALL_BRANCHES.map((b) => (
                    <label key={b} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.84rem' }}>
                      <input
                        type="checkbox"
                        checked={newDrive.allowedBranches.includes(b)}
                        onChange={() => toggleBranch(b)}
                      />
                      {b}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Job Description (min 15 chars)</label>
                <textarea
                  className="textarea"
                  value={newDrive.description}
                  onChange={(e) => setNewDrive({ ...newDrive, description: e.target.value })}
                  minLength={15}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attach JD PDF (optional, Multer upload)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="input"
                  onChange={(e) => setJdFile(e.target.files?.[0] || null)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Publish Drive
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Applicants Modal */}
      {applicantsModal.open && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 860 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>
                  Applicants — {applicantsModal.drive?.companyName}
                </h2>
                <p className="page-subtitle">{applicantsModal.drive?.role}</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setApplicantsModal({ open: false, drive: null, list: [] })}
              >
                Close
              </button>
            </div>

            {applicantsModal.list.length === 0 ? (
              <p>No students have applied to this drive yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {applicantsModal.list.map((app) => {
                  const edit = statusEdit[app._id] || {};
                  return (
                    <div key={app._id} className="card" style={{ background: 'var(--surface-alt)', padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                        <div>
                          <strong>{app.student?.name}</strong> ({app.student?.rollNumber || 'No Roll'})
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                            {app.student?.branch} • CGPA: {app.student?.cgpa} • Backlogs: {app.student?.activeBacklogs}
                          </div>
                        </div>
                        {app.student?.resume?.filename && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleViewStudentResume(app.student._id)}
                          >
                            <ExternalLink size={14} />
                            View Resume
                          </button>
                        )}
                      </div>

                      <div className="grid-3" style={{ gap: 10 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Status</label>
                          <select
                            className="select"
                            value={edit.status}
                            onChange={(e) =>
                              setStatusEdit((prev) => ({
                                ...prev,
                                [app._id]: { ...prev[app._id], status: e.target.value }
                              }))
                            }
                          >
                            <option value="Applied">Applied</option>
                            <option value="Shortlisted">Shortlisted</option>
                            <option value="Interview Scheduled">Interview Scheduled</option>
                            <option value="Selected">Selected</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">TPO Remarks</label>
                          <input
                            className="input"
                            value={edit.adminRemarks}
                            onChange={(e) =>
                              setStatusEdit((prev) => ({
                                ...prev,
                                [app._id]: { ...prev[app._id], adminRemarks: e.target.value }
                              }))
                            }
                            placeholder="Round feedback..."
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%' }}
                            onClick={() => handleUpdateApplicantStatus(app._id)}
                          >
                            Update Status
                          </button>
                        </div>
                      </div>

                      {edit.status === 'Interview Scheduled' && (
                        <div className="grid-3" style={{ gap: 10, marginTop: 10 }}>
                          <input
                            className="input"
                            placeholder="Round (e.g. Tech Round 1)"
                            value={edit.roundName}
                            onChange={(e) =>
                              setStatusEdit((prev) => ({
                                ...prev,
                                [app._id]: { ...prev[app._id], roundName: e.target.value }
                              }))
                            }
                          />
                          <input
                            type="datetime-local"
                            className="input"
                            value={edit.dateTime}
                            onChange={(e) =>
                              setStatusEdit((prev) => ({
                                ...prev,
                                [app._id]: { ...prev[app._id], dateTime: e.target.value }
                              }))
                            }
                          />
                          <input
                            className="input"
                            placeholder="Venue or Meet link"
                            value={edit.venueOrLink}
                            onChange={(e) =>
                              setStatusEdit((prev) => ({
                                ...prev,
                                [app._id]: { ...prev[app._id], venueOrLink: e.target.value }
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
