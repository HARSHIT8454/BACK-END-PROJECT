import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../api/client';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const res = await api.get('/analytics/overview');
        setData(res.data.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to fetch placement analytics'));
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading placement analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const { summary, applicationsByStatus, branchWiseStats, topDrives } = data;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">TPO Placement Analytics</h1>
          <p className="page-subtitle">
            Real-time statistics computed via MongoDB Aggregation Pipelines.
          </p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="stat-label">Placement Rate</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {summary.placementRate}%
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {summary.placedStudents} of {summary.totalStudents} students placed
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Active Drives</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {summary.openDrives}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {summary.totalDrives} total drives posted
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Highest Package</div>
          <div className="stat-value">{summary.highestCtcLpa} LPA</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Avg CTC: {summary.avgCtcLpa} LPA
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.totalApplications}</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {summary.totalPrepPosts} prep posts shared
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Application Pipeline Funnel</h2>
          {applicationsByStatus.length === 0 ? (
            <p className="page-subtitle">No applications recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {applicationsByStatus.map((row) => (
                    <tr key={row.status}>
                      <td>
                        <span className="badge badge-primary">{row.status}</span>
                      </td>
                      <td>
                        <strong>{row.count}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Branch-Wise Student & Placement Stats</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Students</th>
                  <th>Placed</th>
                  <th>Avg CGPA</th>
                </tr>
              </thead>
              <tbody>
                {branchWiseStats.map((row) => (
                  <tr key={row.branch}>
                    <td>
                      <strong>{row.branch}</strong>
                    </td>
                    <td>{row.totalStudents}</td>
                    <td>{row.placedStudents}</td>
                    <td>{row.avgCgpa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Top Drives by Applicant Volume</h2>
        {topDrives.length === 0 ? (
          <p className="page-subtitle">No drive applications yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>CTC (LPA)</th>
                  <th>Applicants</th>
                  <th>Selected</th>
                </tr>
              </thead>
              <tbody>
                {topDrives.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <strong>{d.companyName}</strong>
                    </td>
                    <td>{d.role}</td>
                    <td>{d.ctcLpa} LPA</td>
                    <td>{d.applicantCount}</td>
                    <td>
                      <span className="badge badge-success">{d.selectedCount}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
