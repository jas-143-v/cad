import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

const PALETTE = [
  { bg: 'rgba(99,102,241,.15)',  color: 'var(--indigo-300)' },
  { bg: 'rgba(20,184,166,.12)',  color: 'var(--teal-400)'   },
  { bg: 'rgba(245,158,11,.12)',  color: '#fbbf24'            },
  { bg: 'rgba(239,68,68,.1)',    color: 'var(--danger-text)' },
  { bg: 'rgba(168,85,247,.12)',  color: '#c084fc'            },
];

export default function Providers({
  application,
  providers,
  selectedProvider,
  onSelect,
  onEdit,
  onAdd,
  onDelete,
}) {
  const navigate = useNavigate();
  const [search,  setSearch]  = useState('');
  const [confirm, setConfirm] = useState({ open: false, id: null, name: '' });

  if (!application) {
    return (
      <section className="page">
        <header className="page-header">
          <div>
            <h1>Providers</h1>
            <p>Select an application first to view and manage providers.</p>
          </div>
        </header>
        <div className="empty-card">
          <div className="empty-card__icon">⬡</div>
          <p>No application selected</p>
          <button type="button" className="primary" onClick={() => navigate('/applications')}>
            Go to Applications
          </button>
        </div>
      </section>
    );
  }

  const filtered = providers.filter((p) =>
    p.providerCode?.toLowerCase().includes(search.toLowerCase()) ||
    p.identificationPath?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteClick = (prov) =>
    setConfirm({ open: true, id: prov.providerId, name: prov.providerCode });

  const handleDeleteConfirm = () => {
    onDelete(confirm.id);
    setConfirm({ open: false, id: null, name: '' });
    toast(`${confirm.name} deleted.`, 'success');
  };

  const handleSelectSettings = (prov) => {
    onSelect(prov);
    navigate('/provider-detail');
  };

  return (
    <section className="page">
      <ConfirmDialog
        open={confirm.open}
        title={`Delete "${confirm.name}"?`}
        message="This will permanently remove the provider and all its settings — folders, procedures, field mappings, rules, email, retry, and metadata. This action cannot be undone."
        confirmLabel="Delete"
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirm({ open: false, id: null, name: '' })}
      />

      <header className="page-header">
        <div>
          <h1>Providers</h1>
          <p>
            Showing providers for{' '}
            <strong style={{ color: 'var(--indigo-200)' }}>{application.applicationCode}</strong>
            {application.applicationName ? ` — ${application.applicationName}` : ''}
          </p>
        </div>
        <div className="page-header-actions">
          <input
            type="search"
            className="search-input"
            placeholder="Search providers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="primary" onClick={onAdd}>
            + Add provider
          </button>
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="empty-card">
          <div className="empty-card__icon">⬡</div>
          <p>
            {search
              ? `No providers match "${search}".`
              : 'No providers yet. Click Add provider to get started.'}
          </p>
          {!search && (
            <button type="button" className="primary sm" onClick={onAdd}>
              + Add provider
            </button>
          )}
        </div>
      ) : (
        <div className="provider-cards-grid">
          {filtered.map((prov, i) => {
            const pal = PALETTE[i % PALETTE.length];
            const isSelected = selectedProvider?.providerId === prov.providerId;
            const initials = prov.providerCode?.slice(0, 2).toUpperCase() || '??';
            return (
              <div
                key={prov.providerId}
                className={`provider-card${isSelected ? ' selected' : ''}`}
                onClick={() => onSelect(prov)}
              >
                <div
                  className="prov-avatar"
                  style={{ background: pal.bg, color: pal.color }}
                >
                  {initials}
                </div>
                <div className="prov-code">{prov.providerCode}</div>
                <div className="prov-path">{prov.identificationPath || 'No path set'}</div>
                {prov.identifierValue && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>
                    ID: {prov.identifierValue}
                  </div>
                )}
                <div className="prov-card-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="primary sm"
                    onClick={() => handleSelectSettings(prov)}
                  >
                    Settings
                  </button>
                  <button
                    type="button"
                    className="secondary sm"
                    onClick={() => onEdit(prov)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="danger sm"
                    onClick={() => handleDeleteClick(prov)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedProvider && (
        <div className="info-banner" style={{ marginTop: 18 }}>
          <span>
            <strong style={{ color: 'var(--indigo-200)' }}>{selectedProvider.providerCode}</strong>
            {' '}is selected.
          </span>
          <button
            type="button"
            className="primary sm"
            onClick={() => navigate('/provider-detail')}
          >
            Open settings →
          </button>
        </div>
      )}
    </section>
  );
}