import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyDraft = { applicationCode: '', applicationName: '' };

export default function Applications({
  applications,
  selectedApplication,
  onSelect,
  onSave,
  onDelete,
}) {
  const navigate = useNavigate();
  const [draft,   setDraft]   = useState(emptyDraft);
  const [search,  setSearch]  = useState('');
  const [confirm, setConfirm] = useState({ open: false, id: null, name: '' });

  useEffect(() => {
    if (!selectedApplication) return;
    setDraft({
      applicationCode: selectedApplication.applicationCode || '',
      applicationName: selectedApplication.applicationName || '',
      applicationId:   selectedApplication.applicationId,
    });
  }, [selectedApplication]);

  const isEditing = Boolean(draft.applicationId);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!draft.applicationCode.trim()) {
      toast('Application code is required.', 'error');
      return;
    }
    if (!draft.applicationName.trim()) {
      toast('Application name is required.', 'error');
      return;
    }

    if (isEditing) {
      const orig = applications.find((a) => a.applicationId === draft.applicationId);
      if (
        orig &&
        orig.applicationCode === draft.applicationCode.trim() &&
        orig.applicationName === draft.applicationName.trim()
      ) {
        toast('No changes detected — nothing to save.', 'warning');
        return;
      }
    }

    onSave(draft);
    setDraft(emptyDraft);
  };

  const handleSelect = (app) => {
    onSelect(app);
    navigate('/providers');
  };

  const handleEditClick = (app) => {
    setDraft({
      applicationCode: app.applicationCode || '',
      applicationName: app.applicationName || '',
      applicationId:   app.applicationId,
    });
  };

  const handleDeleteClick = (app) =>
    setConfirm({ open: true, id: app.applicationId, name: app.applicationCode });

  const handleDeleteConfirm = () => {
    onDelete(confirm.id);
    setConfirm({ open: false, id: null, name: '' });
    if (draft.applicationId === confirm.id) setDraft(emptyDraft);
  };

  const clearForm = () => setDraft(emptyDraft);

  const filtered = applications.filter((a) =>
    a.applicationCode?.toLowerCase().includes(search.toLowerCase()) ||
    a.applicationName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="page">
      <ConfirmDialog
        open={confirm.open}
        title={`Delete "${confirm.name}"?`}
        message="This will permanently remove the application and all its associated providers, folders, procedures, mappings, and rules. This action cannot be undone."
        confirmLabel="Delete"
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirm({ open: false, id: null, name: '' })}
      />

      <header className="page-header">
        <div>
          <h1>Applications</h1>
          <p>Manage the applications used by the file processing service</p>
        </div>
      </header>

      <div className="page-grid">
        {/* LEFT — list */}
        <div className="panel">
          <div className="panel-header">
            <h2>Application list</h2>
            <div className="panel-header-actions">
              <input
                type="search"
                className="search-input"
                placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th style={{ width: 180, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="3" className="empty-state">
                    {search ? `No results for "${search}".` : 'No applications found.'}
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr
                    key={app.applicationId}
                    className={selectedApplication?.applicationId === app.applicationId ? 'selected-row' : ''}
                  >
                    <td><span className="code-badge">{app.applicationCode}</span></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{app.applicationName || '—'}</td>
                    <td>
                      <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                        <button type="button" className="primary sm" onClick={() => handleSelect(app)}>
                          Select
                        </button>
                        <button type="button" className="secondary sm" onClick={() => handleEditClick(app)}>
                          Edit
                        </button>
                        <button type="button" className="danger sm" onClick={() => handleDeleteClick(app)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* RIGHT — form */}
        <div>
          <div className="panel">
            <div className="panel-header">
              <h2>{isEditing ? `Edit — ${draft.applicationCode}` : 'New application'}</h2>
            </div>
            <div style={{ padding: '18px 20px' }}>
              <form onSubmit={handleSubmit} className="stacked-form">
                <label>
                  Code <span className="required-star">*</span>
                  <input
                    value={draft.applicationCode}
                    onChange={(e) => setDraft((p) => ({ ...p, applicationCode: e.target.value }))}
                    placeholder="e.g. APP01"
                  />
                </label>
                <label>
                  Name <span className="required-star">*</span>
                  <input
                    value={draft.applicationName}
                    onChange={(e) => setDraft((p) => ({ ...p, applicationName: e.target.value }))}
                    placeholder="Application name"
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" className="primary">
                    {isEditing ? 'Update' : 'Save'}
                  </button>
                  <button type="button" className="secondary" onClick={clearForm}>
                    Clear
                  </button>
                  {isEditing && (
                    <button type="button" className="secondary" onClick={clearForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {selectedApplication && (
            <div className="info-banner">
              <span>
                <strong style={{ color: 'var(--indigo-200)' }}>{selectedApplication.applicationCode}</strong>
                {' '}is currently selected.
              </span>
              <button type="button" className="primary sm" onClick={() => navigate('/providers')}>
                Go to Providers →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}