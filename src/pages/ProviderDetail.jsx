import { useEffect, useState } from 'react';
import {
  getProviderFolders, saveProviderFolders,
  getProviderProcedures, saveProviderProcedure, deleteProviderProcedure,
  getFieldMappings, saveFieldMapping, deleteFieldMapping,
  getProviderRules, saveProviderRule, deleteProviderRule,
  getProviderServiceMetadataRows, saveProviderServiceMetadataRow, deleteProviderServiceMetadata,
} from '../services/api';
import EmailSettings from './EmailSettings';
import RetrySettings from './RetrySettings';
import { toast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

const TABS = {
  folders:    'Folders',
  procedures: 'Procedures',
  mappings:   'Field mappings',
  rules:      'Rules',
  metadata:   'Service metadata',
  email:      'Email',
  retry:      'Retry',
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const normalizeMetadata = (row) => ({
  cdServiceMetaDataId: row.cdServiceMetaDataId ?? row.CdServiceMetaDataId ?? 0,
  applicationId:       row.applicationId ?? row.ApplicationId ?? 0,
  providerId:          row.providerId    ?? row.ProviderId    ?? 0,
  operatorType:        row.operatorType  ?? row.OperatorType  ?? 0,
  value:               row.value         ?? row.Value         ?? '',
  orinNum:             row.orinNum ?? row.ORINum ?? row.oRINum ?? row.oriNum ?? '',
  isActive:            row.isActive ?? row.IsActive ?? false,
  createdDate:         row.createdDate ?? row.CreatedDate ?? null,
  updatedDate:         row.updatedDate ?? row.UpdatedDate ?? null,
  tempId:              row.tempId,
});

const emptyFolder = (provider, application) => ({
  folderConfigId:    0,
  applicationId:     provider.applicationId ?? application?.applicationId ?? 0,
  providerId:        provider.providerId,
  sourceFolder:      '',
  doneFolder:        '',
  errorFolder:       '',
  retryFolder:       '',
  otherAgencyFolder: '',
});

// ── Component ─────────────────────────────────────────────────────────────────

export default function ProviderDetail({ application, provider }) {
  const [activeSection, setActiveSection] = useState('folders');
  const [folders,       setFolders]       = useState(null);
  const [originalFolders, setOriginalFolders] = useState(null);
  const [procedures,    setProcedures]    = useState([]);
  const [mappings,      setMappings]      = useState([]);
  const [rules,         setRules]         = useState([]);
  const [metadataRows,  setMetadataRows]  = useState([]);
  const [loading,       setLoading]       = useState(false);
  const [confirm,       setConfirm]       = useState({ open: false });

  // ── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!provider) return;
    setLoading(true);
    const blank = emptyFolder(provider, application);

    Promise.all([
      getProviderFolders(provider.providerId),
      getProviderProcedures(provider.providerId),
      getFieldMappings(provider.providerId),
      getProviderRules(provider.providerId),
      getProviderServiceMetadataRows(provider.providerId),
    ])
      .then(([f, p, m, r, md]) => {
        const fo = f ?? blank;
        setFolders(fo);
        setOriginalFolders(fo);
        setProcedures(p  || []);
        setMappings(m    || []);
        setRules(r       || []);
        setMetadataRows((md || []).map(normalizeMetadata));
      })
      .catch(() => {
        setFolders(blank); setOriginalFolders(blank);
        setProcedures([]); setMappings([]); setRules([]); setMetadataRows([]);
      })
      .finally(() => setLoading(false));
  }, [provider]);

  // ── Generic row updater ───────────────────────────────────────────────────
  const updateRow = (setter, idField, idVal, field, value) => {
    setter((prev) => prev.map((item) =>
      item[idField] === idVal ? { ...item, [field]: value } : item
    ));
  };

  // ── Folders ───────────────────────────────────────────────────────────────
  const saveFolders = async () => {
    if (!folders) return;

    // Detect no change
    if (originalFolders && JSON.stringify(folders) === JSON.stringify(originalFolders)) {
      toast('No changes detected — nothing to save.', 'warning');
      return;
    }

    // Require at least source folder
    if (!folders.sourceFolder.trim()) {
      toast('Source folder path is required.', 'error');
      return;
    }

    try {
      const payload = { ...folders, applicationId: folders.applicationId || application?.applicationId || 0 };
      await saveProviderFolders(provider.providerId, payload);
      setOriginalFolders(payload);
      toast('Folder settings saved.', 'success');
    } catch {
      toast('Failed to save folder settings.', 'error');
    }
  };

  const cancelFolders = () => { if (originalFolders) setFolders(originalFolders); };

  // ── Procedures ────────────────────────────────────────────────────────────
  const addProcedure = () =>
    setProcedures((prev) => [
      ...prev,
      { procedureId: 0, _tempId: Date.now(), procedureName: '', executionOrder: prev.length + 1, isRepeatable: false },
    ]);

  const saveProcedure = async (proc) => {
    if (!proc.procedureName.trim()) {
      toast('Procedure name is required.', 'error');
      return;
    }
    try {
      const saved = await saveProviderProcedure(provider.providerId, proc);
      setProcedures((prev) =>
        prev.map((item) =>
          (proc.procedureId && item.procedureId === proc.procedureId) ||
          (proc._tempId && item._tempId === proc._tempId)
            ? (saved ?? proc)
            : item
        )
      );
      toast('Procedure saved.', 'success');
    } catch {
      toast('Failed to save procedure.', 'error');
    }
  };

  const deleteProcedure = (proc) => {
    setConfirm({
      open: true,
      title: 'Delete procedure',
      message: `Delete "${proc.procedureName}"? All associated field mappings and rules will also be removed.`,
      onConfirm: async () => {
        setConfirm({ open: false });
        try {
          if (proc.procedureId) await deleteProviderProcedure(provider.providerId, proc.procedureId);
          setProcedures((prev) => prev.filter((p) =>
            proc.procedureId ? p.procedureId !== proc.procedureId : p._tempId !== proc._tempId
          ));
          toast('Procedure deleted.', 'success');
        } catch { toast('Failed to delete procedure.', 'error'); }
      },
    });
  };

  // ── Field mappings ────────────────────────────────────────────────────────
  const savedProcedures = procedures.filter((p) => p.procedureId && p.procedureId > 0);

  const addMapping = () => {
    if (savedProcedures.length === 0) {
      toast('Save at least one procedure before adding field mappings.', 'warning');
      return;
    }
    setMappings((prev) => [
      ...prev,
      {
        mappingId:     0,
        _tempId:       Date.now(),
        procedureId:   savedProcedures[0].procedureId,  // ✅ FIX: default to first saved, not all
        parameterName: '',
        xmlPath:       '',
        isRequired:    false,
        defaultValue:  '',
      },
    ]);
  };

  const saveMapping = async (map) => {
    if (!map.parameterName.trim()) { toast('Parameter name is required.', 'error'); return; }
    if (!map.xmlPath.trim())       { toast('XML path is required.', 'error'); return; }
    if (!map.procedureId)          { toast('Select a procedure for this mapping.', 'error'); return; }

    try {
      const saved = await saveFieldMapping(provider.providerId, map);
      setMappings((prev) =>
        prev.map((item) =>
          (map.mappingId && item.mappingId === map.mappingId) ||
          (map._tempId && item._tempId === map._tempId)
            ? (saved ?? map)
            : item
        )
      );
      toast('Field mapping saved.', 'success');
    } catch {
      toast('Failed to save field mapping.', 'error');
    }
  };

  const deleteMapping = (map) => {
    setConfirm({
      open: true,
      title: 'Delete field mapping',
      message: `Delete the mapping for "${map.parameterName}"?`,
      onConfirm: async () => {
        setConfirm({ open: false });
        try {
          if (map.mappingId) await deleteFieldMapping(provider.providerId, map.mappingId);
          setMappings((prev) => prev.filter((m) =>
            map.mappingId ? m.mappingId !== map.mappingId : m._tempId !== map._tempId
          ));
          toast('Field mapping deleted.', 'success');
        } catch { toast('Failed to delete field mapping.', 'error'); }
      },
    });
  };

  // ── Rules ─────────────────────────────────────────────────────────────────
  const addRule = () => {
    if (savedProcedures.length === 0) {
      toast('Save at least one procedure before adding rules.', 'warning');
      return;
    }
    setRules((prev) => [
      ...prev,
      {
        ruleId:        0,
        _tempId:       Date.now(),
        procedureId:   savedProcedures[0].procedureId,
        parameterName: '',
        ruleType:      '',
        ruleValue:     '',
        ruleCategory:  '',
        ruleOrder:     prev.length + 1,
        isActive:      true,
      },
    ]);
  };

  const saveRule = async (rule) => {
    if (!rule.parameterName.trim()) { toast('Parameter name is required.', 'error'); return; }
    if (!rule.ruleType.trim())      { toast('Rule type is required.', 'error'); return; }
    try {
      const saved = await saveProviderRule(provider.providerId, rule);
      setRules((prev) =>
        prev.map((item) =>
          (rule.ruleId && item.ruleId === rule.ruleId) ||
          (rule._tempId && item._tempId === rule._tempId)
            ? (saved ?? rule)
            : item
        )
      );
      toast('Rule saved.', 'success');
    } catch {
      toast('Failed to save rule.', 'error');
    }
  };

  const deleteRule = (rule) => {
    setConfirm({
      open: true,
      title: 'Delete rule',
      message: `Delete the rule for "${rule.parameterName}"?`,
      onConfirm: async () => {
        setConfirm({ open: false });
        try {
          if (rule.ruleId) await deleteProviderRule(provider.providerId, rule.ruleId);
          setRules((prev) => prev.filter((r) =>
            rule.ruleId ? r.ruleId !== rule.ruleId : r._tempId !== rule._tempId
          ));
          toast('Rule deleted.', 'success');
        } catch { toast('Failed to delete rule.', 'error'); }
      },
    });
  };

  // ── Metadata ──────────────────────────────────────────────────────────────
  const addMetadataRow = () =>
    setMetadataRows((prev) => [
      ...prev,
      { cdServiceMetaDataId: 0, tempId: `new-${Date.now()}`, operatorType: 1, value: '', orinNum: '', isActive: true },
    ]);

  const updateMetadata = (key, field, value) =>
    setMetadataRows((prev) =>
      prev.map((item) =>
        (item.cdServiceMetaDataId && item.cdServiceMetaDataId === key) ||
        (item.tempId && item.tempId === key)
          ? { ...item, [field]: value }
          : item
      )
    );

  const saveMetadata = async (row) => {
    if (!row.value.trim()) { toast('Value is required.', 'error'); return; }
    try {
      const payload = {
        ...row,
        ORINum:             row.orinNum ?? '',
        OperatorType:       row.operatorType,
        Value:              row.value,
        IsActive:           row.isActive,
        CdServiceMetaDataId: row.cdServiceMetaDataId ?? 0,
      };
      const saved = await saveProviderServiceMetadataRow(provider.providerId, payload);
      const normalized = normalizeMetadata(saved);
      setMetadataRows((prev) =>
        prev.map((item) =>
          (item.cdServiceMetaDataId && item.cdServiceMetaDataId === normalized.cdServiceMetaDataId) ||
          (item.tempId && item.tempId === row.tempId)
            ? normalized
            : item
        )
      );
      toast('Metadata row saved.', 'success');
    } catch {
      toast('Failed to save metadata row.', 'error');
    }
  };

  const deleteMetadata = (row) => {
    setConfirm({
      open: true,
      title: 'Delete metadata row',
      message: 'Delete this service metadata row?',
      onConfirm: async () => {
        setConfirm({ open: false });
        try {
          if (row.cdServiceMetaDataId) await deleteProviderServiceMetadata(provider.providerId, row.cdServiceMetaDataId);
          setMetadataRows((prev) => prev.filter((item) =>
            row.cdServiceMetaDataId ? item.cdServiceMetaDataId !== row.cdServiceMetaDataId : item.tempId !== row.tempId
          ));
          toast('Metadata row deleted.', 'success');
        } catch { toast('Failed to delete metadata row.', 'error'); }
      },
    });
  };

  // ── Guards ────────────────────────────────────────────────────────────────
  if (!provider) {
    return (
      <section className="page">
        <header className="page-header">
          <h1>Provider settings</h1>
          <p>Select a provider from the Providers page to manage its settings.</p>
        </header>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="page">
        <div className="loading-state">Loading provider settings…</div>
      </section>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <section className="page">
      <ConfirmDialog
        open={confirm.open}
        title={confirm.title || 'Confirm delete'}
        message={confirm.message || ''}
        confirmLabel="Delete"
        danger
        onConfirm={confirm.onConfirm}
        onCancel={() => setConfirm({ open: false })}
      />

      <header className="page-header">
        <div>
          <h1>{provider.providerCode} — Settings</h1>
          <p>Folders · Procedures · Field mappings · Rules · Metadata · Email · Retry</p>
        </div>
      </header>

      <div className="tabs">
        {Object.entries(TABS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={activeSection === key ? 'active' : ''}
            onClick={() => setActiveSection(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── FOLDERS ── */}
      {activeSection === 'folders' && folders && (
        <div className="panel">
          <div className="panel-header"><h2>Folder paths</h2></div>
          <div style={{ padding: '20px' }}>
            <div className="settings-form-grid">
              {[
                ['sourceFolder',      'Source folder',       true],
                ['doneFolder',        'Done folder',         false],
                ['errorFolder',       'Error folder',        false],
                ['retryFolder',       'Retry folder',        false],
                ['otherAgencyFolder', 'Other agency folder', false],
              ].map(([field, label, required]) => (
                <div className="settings-row" key={field}>
                  <span className="settings-label">
                    {label}{required && <span className="required-star"> *</span>}
                  </span>
                  <input
                    value={folders[field] || ''}
                    onChange={(e) => setFolders((prev) => ({ ...prev, [field]: e.target.value }))}
                    placeholder={`/path/to/${field.replace('Folder', '').toLowerCase()}`}
                  />
                </div>
              ))}
            </div>
            <div className="form-actions" style={{ marginTop: 24 }}>
              <button type="button" className="primary" onClick={saveFolders}>Save folders</button>
              <button type="button" className="secondary" onClick={cancelFolders}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── PROCEDURES ── */}
      {activeSection === 'procedures' && (
        <div className="panel">
          <div className="panel-header">
            <h2>Procedures</h2>
            <button type="button" className="primary sm" onClick={addProcedure}>+ Add</button>
          </div>
          {procedures.length === 0 ? (
            <p className="empty-state">No procedures yet. Click + Add to create one.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name <span className="required-star">*</span></th>
                  <th style={{ width: 100 }}>Order</th>
                  <th style={{ width: 110 }}>Repeatable</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {procedures.map((proc) => {
                  const key = proc.procedureId || proc._tempId;
                  return (
                    <tr key={key}>
                      <td>
                        <input
                          value={proc.procedureName || ''}
                          onChange={(e) => updateRow(setProcedures, proc.procedureId ? 'procedureId' : '_tempId', key, 'procedureName', e.target.value)}
                          placeholder="Procedure name"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={proc.executionOrder || 0}
                          onChange={(e) => updateRow(setProcedures, proc.procedureId ? 'procedureId' : '_tempId', key, 'executionOrder', Number(e.target.value))}
                          style={{ maxWidth: 80 }}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={proc.isRepeatable || false}
                          onChange={(e) => updateRow(setProcedures, proc.procedureId ? 'procedureId' : '_tempId', key, 'isRepeatable', e.target.checked)}
                        />
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button type="button" className="primary sm" onClick={() => saveProcedure(proc)}>Save</button>
                          <button type="button" className="danger sm" onClick={() => deleteProcedure(proc)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── FIELD MAPPINGS ── */}
      {activeSection === 'mappings' && (
        <div className="panel">
          <div className="panel-header">
            <h2>Field mappings</h2>
            <button type="button" className="primary sm" onClick={addMapping}>+ Add</button>
          </div>
          {mappings.length === 0 ? (
            <p className="empty-state">No field mappings yet. Add and save a procedure first, then add mappings.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Procedure <span className="required-star">*</span></th>
                  <th>Parameter <span className="required-star">*</span></th>
                  <th>XML path <span className="required-star">*</span></th>
                  <th style={{ width: 90 }}>Required</th>
                  <th>Default</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map((map) => {
                  const key = map.mappingId || map._tempId;
                  const idField = map.mappingId ? 'mappingId' : '_tempId';
                  return (
                    <tr key={key}>
                      <td>
                        <select
                          value={map.procedureId || ''}
                          onChange={(e) => updateRow(setMappings, idField, key, 'procedureId', Number(e.target.value))}
                        >
                          <option value="">Select procedure</option>
                          {savedProcedures.map((p) => (
                            <option key={p.procedureId} value={p.procedureId}>{p.procedureName}</option>
                          ))}
                        </select>
                      </td>
                      <td><input value={map.parameterName || ''} placeholder="@paramName" onChange={(e) => updateRow(setMappings, idField, key, 'parameterName', e.target.value)} /></td>
                      <td><input value={map.xmlPath || ''} placeholder="/path/node" onChange={(e) => updateRow(setMappings, idField, key, 'xmlPath', e.target.value)} /></td>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={map.isRequired || false} onChange={(e) => updateRow(setMappings, idField, key, 'isRequired', e.target.checked)} />
                      </td>
                      <td><input value={map.defaultValue || ''} onChange={(e) => updateRow(setMappings, idField, key, 'defaultValue', e.target.value)} /></td>
                      <td>
                        <div className="action-buttons">
                          <button type="button" className="primary sm" onClick={() => saveMapping(map)}>Save</button>
                          <button type="button" className="danger sm" onClick={() => deleteMapping(map)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── RULES ── */}
      {activeSection === 'rules' && (
        <div className="panel">
          <div className="panel-header">
            <h2>Provider rules</h2>
            <button type="button" className="primary sm" onClick={addRule}>+ Add</button>
          </div>
          {rules.length === 0 ? (
            <p className="empty-state">No rules configured. Add and save a procedure first, then add rules.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Parameter <span className="required-star">*</span></th>
                  <th>Rule type <span className="required-star">*</span></th>
                  <th>Rule value</th>
                  <th>Category</th>
                  <th style={{ width: 80 }}>Active</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => {
                  const key = rule.ruleId || rule._tempId;
                  const idField = rule.ruleId ? 'ruleId' : '_tempId';
                  return (
                    <tr key={key}>
                      <td><input value={rule.parameterName || ''} onChange={(e) => updateRow(setRules, idField, key, 'parameterName', e.target.value)} /></td>
                      <td><input value={rule.ruleType || ''} onChange={(e) => updateRow(setRules, idField, key, 'ruleType', e.target.value)} /></td>
                      <td><input value={rule.ruleValue || ''} onChange={(e) => updateRow(setRules, idField, key, 'ruleValue', e.target.value)} /></td>
                      <td><input value={rule.ruleCategory || ''} onChange={(e) => updateRow(setRules, idField, key, 'ruleCategory', e.target.value)} /></td>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={rule.isActive || false} onChange={(e) => updateRow(setRules, idField, key, 'isActive', e.target.checked)} />
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button type="button" className="primary sm" onClick={() => saveRule(rule)}>Save</button>
                          <button type="button" className="danger sm" onClick={() => deleteRule(rule)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── METADATA ── */}
      {activeSection === 'metadata' && (
        <div className="panel">
          <div className="panel-header">
            <h2>Service metadata</h2>
            <button type="button" className="primary sm" onClick={addMetadataRow}>+ Add</button>
          </div>
          {metadataRows.length === 0 ? (
            <p className="empty-state">No metadata rows yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 120 }}>Operator type</th>
                  <th>Value <span className="required-star">*</span></th>
                  <th>ORI number</th>
                  <th style={{ width: 80 }}>Active</th>
                  <th style={{ width: 100 }}>Created</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {metadataRows.map((row) => {
                  const key = row.cdServiceMetaDataId || row.tempId;
                  return (
                    <tr key={key}>
                      <td><input type="number" value={row.operatorType ?? ''} onChange={(e) => updateMetadata(key, 'operatorType', Number(e.target.value))} style={{ maxWidth: 100 }} /></td>
                      <td><input value={row.value ?? ''} placeholder="Value" onChange={(e) => updateMetadata(key, 'value', e.target.value)} /></td>
                      <td><input value={row.orinNum ?? ''} onChange={(e) => updateMetadata(key, 'orinNum', e.target.value)} /></td>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={row.isActive ?? false} onChange={(e) => updateMetadata(key, 'isActive', e.target.checked)} />
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>
                        {row.createdDate ? new Date(row.createdDate).toLocaleDateString() : '—'}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button type="button" className="primary sm" onClick={() => saveMetadata(row)}>Save</button>
                          <button type="button" className="danger sm" onClick={() => deleteMetadata(row)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── EMAIL ── */}
      {activeSection === 'email' && (
        <div className="panel">
          <EmailSettings application={application} provider={provider} />
        </div>
      )}

      {/* ── RETRY ── */}
      {activeSection === 'retry' && (
        <div className="panel">
          <RetrySettings application={application} provider={provider} />
        </div>
      )}
    </section>
  );
}