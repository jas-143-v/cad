import { useEffect, useState } from 'react';
import { getRetrySettings, saveRetrySettings, getProviderRetrySettings, saveProviderRetrySettings } from '../services/api';
import { toast } from '../components/Toast';

const defaultSettings = (providerId = 0, applicationId = 0) => ({
  retrySettingId: 0,
  applicationId,
  providerId,
  enabled: false,
  maxAttempts: 3,
  delaySeconds: 30,
});

export default function RetrySettings({ application, provider }) {
  const [settings, setSettings] = useState(defaultSettings());
  const [original, setOriginal] = useState(null);
  const isProvider = Boolean(provider);

  useEffect(() => {
    if (isProvider) {
      getProviderRetrySettings(provider.providerId)
        .then((data) => { const s = data || defaultSettings(provider.providerId); setSettings(s); setOriginal(s); })
        .catch(() => { const s = defaultSettings(provider.providerId); setSettings(s); setOriginal(s); });
      return;
    }
    if (!application) return;
    getRetrySettings(application.applicationId)
      .then((data) => { const s = { ...(data || {}), applicationId: application.applicationId }; setSettings(s); setOriginal(s); })
      .catch(() => { const s = defaultSettings(0, application.applicationId); setSettings(s); setOriginal(s); });
  }, [application, isProvider, provider]);

  if (!application && !provider) {
    return <div className="panel-header"><h2>Retry settings</h2></div>;
  }

  const validate = () => {
    if (settings.maxAttempts < 1) { toast('Max attempts must be at least 1.', 'error'); return false; }
    if (settings.delaySeconds < 0) { toast('Delay seconds cannot be negative.', 'error'); return false; }
    return true;
  };

  const save = async () => {
    if (!validate()) return;
    if (original && JSON.stringify(settings) === JSON.stringify(original)) {
      toast('No changes detected — nothing to save.', 'warning');
      return;
    }
    try {
      if (isProvider) {
        await saveProviderRetrySettings(provider.providerId, settings);
      } else {
        await saveRetrySettings(application.applicationId, settings);
      }
      setOriginal(settings);
      toast('Retry settings saved successfully.', 'success');
    } catch {
      toast('Failed to save retry settings.', 'error');
    }
  };

  const reset = () => { if (original) setSettings(original); };
  const set = (field, value) => setSettings((prev) => ({ ...prev, [field]: value }));
  const entityName = isProvider ? provider.providerName : application.applicationCode;

  return (
    <>
      <div className="panel-header">
        <h2>Retry settings — {entityName}</h2>
      </div>
      <div style={{ padding: '20px' }}>
        <div className="settings-form-grid">
          <div className="settings-row">
            <span className="settings-label">Enabled</span>
            <label className="toggle">
              <input type="checkbox" checked={settings.enabled} onChange={(e) => set('enabled', e.target.checked)} />
              <span className="toggle__track" />
            </label>
          </div>
          <div className="settings-row">
            <span className="settings-label">Max attempts</span>
            <input type="number" min="1" max="20" value={settings.maxAttempts} onChange={(e) => set('maxAttempts', Number(e.target.value))} style={{ maxWidth: 120 }} />
          </div>
          <div className="settings-row">
            <span className="settings-label">Delay (seconds)</span>
            <input type="number" min="0" value={settings.delaySeconds} onChange={(e) => set('delaySeconds', Number(e.target.value))} style={{ maxWidth: 120 }} />
          </div>
        </div>
        <div className="form-actions" style={{ marginTop: 24 }}>
          <button type="button" className="primary" onClick={save}>Save retry settings</button>
          <button type="button" className="secondary" onClick={reset}>Cancel</button>
        </div>
      </div>
    </>
  );
}