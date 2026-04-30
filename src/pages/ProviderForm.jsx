import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '../components/Toast';

const emptyDraft = {
  providerCode: '',
  identificationPath: '',
  identifierValue: '',
  callerNameNode: '',
  callNumberNode: '',
  primaryOfficerNameNode: '',
  officersNode: '',
};

export default function ProviderForm({ application, provider, onSave, onCancel }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(emptyDraft);

  useEffect(() => {
    if (!provider) { setDraft(emptyDraft); return; }
    setDraft({
      providerId:             provider.providerId,
      providerCode:           provider.providerCode || '',
      identificationPath:     provider.identificationPath || '',
      identifierValue:        provider.identifierValue || '',
      callerNameNode:         provider.callerNameNode || '',
      callNumberNode:         provider.callNumberNode || '',
      primaryOfficerNameNode: provider.primaryOfficerNameNode || '',
      officersNode:           provider.officersNode || '',
    });
  }, [provider]);

  if (!application) {
    return (
      <section className="page">
        <header className="page-header">
          <h1>Provider form</h1>
          <p>Select an application first to add or edit a provider.</p>
        </header>
      </section>
    );
  }

  const set = (field) => (e) => setDraft((p) => ({ ...p, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!draft.providerCode.trim()) {
      toast('Provider code is required.', 'error');
      return;
    }

    if (draft.providerId && provider) {
      const same =
        provider.providerCode           === draft.providerCode.trim() &&
        provider.identificationPath     === draft.identificationPath.trim() &&
        provider.identifierValue        === draft.identifierValue.trim() &&
        provider.callerNameNode         === draft.callerNameNode.trim() &&
        provider.callNumberNode         === draft.callNumberNode.trim() &&
        provider.primaryOfficerNameNode === draft.primaryOfficerNameNode.trim() &&
        provider.officersNode           === draft.officersNode.trim();

      if (same) {
        toast('No changes detected — nothing to save.', 'warning');
        return;
      }
    }

    await onSave({ ...draft, applicationId: application.applicationId });
  };

  const cancel = onCancel ?? (() => navigate('/providers'));
  const isEditing = Boolean(provider);

  const FIELDS = [
    { key: 'providerCode',           label: 'Provider code',          required: true,  placeholder: 'e.g. PROV01' },
    { key: 'identificationPath',     label: 'Identification path',    required: false, placeholder: '/root/identification/path' },
    { key: 'identifierValue',        label: 'Identifier value',       required: false, placeholder: '' },
    { key: 'callerNameNode',         label: 'Caller name node',       required: false, placeholder: '' },
    { key: 'callNumberNode',         label: 'Call number node',       required: false, placeholder: '' },
    { key: 'primaryOfficerNameNode', label: 'Primary officer node',   required: false, placeholder: '' },
    { key: 'officersNode',           label: 'Officers node',          required: false, placeholder: '' },
  ];

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>{isEditing ? 'Edit provider' : 'Add provider'}</h1>
          <p>
            {isEditing
              ? `Editing "${provider.providerCode}" for ${application.applicationCode}`
              : `Adding a new provider for ${application.applicationCode}`}
          </p>
        </div>
      </header>

      <div className="panel" style={{ maxWidth: 580 }}>
        <div className="panel-header">
          <h2>{isEditing ? 'Provider details' : 'New provider'}</h2>
        </div>
        <div style={{ padding: '18px 20px' }}>
          <form onSubmit={handleSubmit} className="stacked-form">
            {FIELDS.map(({ key, label, required, placeholder }) => (
              <label key={key}>
                {label}
                {required && <span className="required-star"> *</span>}
                <input
                  value={draft[key]}
                  onChange={set(key)}
                  placeholder={placeholder}
                />
              </label>
            ))}
            <div className="form-actions">
              <button type="submit" className="primary">
                {isEditing ? 'Update provider' : 'Save provider'}
              </button>
              <button type="button" className="secondary" onClick={() => setDraft(emptyDraft)}>
                Clear
              </button>
              <button type="button" className="secondary" onClick={cancel}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}