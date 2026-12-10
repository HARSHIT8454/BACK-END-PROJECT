import { useEffect, useState } from 'react';
import { ThumbsUp, Plus, Trash2, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function PrepPage() {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    title: '',
    companyName: '',
    role: '',
    difficulty: 'Medium',
    roundType: 'Complete Experience',
    content: '',
    tips: '',
    tags: ''
  });

  const fetchPrep = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (difficulty) params.difficulty = difficulty;
      const { data } = await api.get('/prep', { params });
      setResources(data.data.resources);
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to load prep resources') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrep();
  }, [difficulty]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/prep', {
        ...form,
        tips: form.tips
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      });
      setShowModal(false);
      setForm({
        title: '',
        companyName: '',
        role: '',
        difficulty: 'Medium',
        roundType: 'Complete Experience',
        content: '',
        tips: '',
        tags: ''
      });
      setFeedback({ type: 'success', text: 'Interview experience published!' });
      fetchPrep();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to publish post') });
    }
  };

  const handleUpvote = async (id) => {
    try {
      await api.post(`/prep/${id}/upvote`);
      fetchPrep();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Could not upvote') });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interview experience?')) return;
    try {
      await api.delete(`/prep/${id}`);
      setFeedback({ type: 'success', text: 'Post deleted.' });
      fetchPrep();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Delete failed') });
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Interview Prep Hub</h1>
          <p className="page-subtitle">
            Peer-shared interview experiences, OA questions, and preparation tips.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Share Experience
        </button>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form
        className="card toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          fetchPrep();
        }}
      >
        <div style={{ flex: '1 1 240px', display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="Search by company, topic, or tag..."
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
          style={{ width: 170 }}
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
      </form>

      {loading ? (
        <div className="card">Loading prep hub...</div>
      ) : resources.length === 0 ? (
        <div className="card">No interview experiences found.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {resources.map((item) => {
            const canDelete = user?.role === 'admin' || item.author?._id === user?._id;
            const upvoted = (item.upvotes || []).includes(user?._id);

            return (
              <div key={item._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{item.title}</h2>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {item.companyName} • {item.role} • Posted by {item.author?.name || 'Student'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="badge badge-info">{item.roundType}</span>
                    <span
                      className={`badge ${
                        item.difficulty === 'Hard'
                          ? 'badge-danger'
                          : item.difficulty === 'Easy'
                            ? 'badge-success'
                            : 'badge-warning'
                      }`}
                    >
                      {item.difficulty}
                    </span>
                  </div>
                </div>

                <p style={{ marginTop: 12, whiteSpace: 'pre-line', fontSize: '0.93rem' }}>{item.content}</p>

                {item.tips?.length > 0 && (
                  <div style={{ marginTop: 12, background: 'var(--surface-alt)', padding: 12, borderRadius: 8 }}>
                    <strong style={{ fontSize: '0.85rem' }}>Key Tips:</strong>
                    <ul style={{ marginLeft: 18, marginTop: 4, fontSize: '0.88rem' }}>
                      {item.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 10 }}>
                  <div className="chip-list">
                    {(item.tags || []).map((tag) => (
                      <span key={tag} className="badge badge-neutral">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${upvoted ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleUpvote(item._id)}
                    >
                      <ThumbsUp size={14} />
                      {item.upvotes?.length || 0}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(item._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Share Interview Experience</h2>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. CloudScale Backend Technical Round"
                  minLength={5}
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    className="input"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <input
                    className="input"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Round Type</label>
                  <select
                    className="select"
                    value={form.roundType}
                    onChange={(e) => setForm({ ...form, roundType: e.target.value })}
                  >
                    <option value="Complete Experience">Complete Experience</option>
                    <option value="Online Assessment">Online Assessment</option>
                    <option value="Technical Interview">Technical Interview</option>
                    <option value="System Design">System Design</option>
                    <option value="HR Interview">HR Interview</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Difficulty</label>
                  <select
                    className="select"
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Detailed Experience (min 20 chars)</label>
                <textarea
                  className="textarea"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  minLength={20}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tips (one per line)</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 65 }}
                  value={form.tips}
                  onChange={(e) => setForm({ ...form, tips: e.target.value })}
                  placeholder="Revise DBMS indexing&#10;Explain REST status codes clearly"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tags (comma separated)</label>
                <input
                  className="input"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="Node.js, MongoDB, DSA"
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
