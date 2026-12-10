import { useEffect, useState } from 'react';
import { Calendar, Clock, XCircle } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';

const statusBadgeClass = (status) => {
  switch (status) {
    case 'Selected':
      return 'badge-success';
    case 'Interview Scheduled':
      return 'badge-primary';
    case 'Shortlisted':
      return 'badge-info';
    case 'Rejected':
      return 'badge-danger';
    default:
      return 'badge-neutral';
  }
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchMyApplications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/applications/my');
      setApplications(data.data.applications);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch applications'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyApplications();
  }, []);

  const handleWithdraw = async (id) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;
    setError('');
    setMessage('');
    try {
      await api.patch(`/applications/${id}/withdraw`);
      setMessage('Application withdrawn.');
      fetchMyApplications();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not withdraw application'));
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">
            Track shortlisting updates, interview schedules, and final offers.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <div className="card">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="card">You have not applied to any placement drives yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {applications.map((app) => (
            <div key={app._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>
                    {app.drive?.companyName || 'Drive Removed'}
                  </h2>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                    {app.drive?.role} • {app.drive?.location} • {app.drive?.ctcLpa} LPA
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={`badge ${statusBadgeClass(app.status)}`}>{app.status}</span>
                  {!['Selected', 'Rejected', 'Withdrawn'].includes(app.status) && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleWithdraw(app._id)}
                    >
                      <XCircle size={14} />
                      Withdraw
                    </button>
                  )}
                </div>
              </div>

              {app.interviewSchedule?.roundName && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 8,
                    background: 'var(--primary-soft)',
                    fontSize: '0.9rem'
                  }}
                >
                  <strong>Interview Scheduled: {app.interviewSchedule.roundName}</strong>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
                    {app.interviewSchedule.dateTime && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={14} />
                        {new Date(app.interviewSchedule.dateTime).toLocaleString()}
                      </span>
                    )}
                    {app.interviewSchedule.venueOrLink && (
                      <span>Venue/Link: {app.interviewSchedule.venueOrLink}</span>
                    )}
                  </div>
                  {app.interviewSchedule.notes && (
                    <div style={{ marginTop: 4, color: 'var(--text-muted)' }}>
                      Note: {app.interviewSchedule.notes}
                    </div>
                  )}
                </div>
              )}

              {app.adminRemarks && (
                <p style={{ marginTop: 10, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <strong>TPO Remarks:</strong> {app.adminRemarks}
                </p>
              )}

              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <Clock size={13} />
                Applied on {new Date(app.createdAt).toLocaleDateString()}
                {app.resumeSnapshot?.originalName && ` • Resume: ${app.resumeSnapshot.originalName}`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
