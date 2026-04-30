import { useEffect, useState } from 'react';
import {
  getEmailSettings, saveEmailSettings,
  getProviderEmailSettings, saveProviderEmailSettings,
} from '../services/api';
import { toast } from '../components/Toast';

const defaultSettings = (providerId = 0, applicationId = 0) => ({
  emailSettingId: 0,
  applicationId,
  providerId,
  enabled: false,
  host: '',
  port: 587,
  enableSsl: true,
  fromEmail: '',
  toEmail: '',
  userName: '',
  password: '',
  sendOnSuccess: false,
  sendOnFailure: true,
});

export default function EmailSettings({ application, provider }) {
  const [settings, setSettings] = useState(defaultSettings());
  const [original, setOriginal] = useState(null);
  const isProvider = Boolean(provider);

  useEffect(() => {
    if (isProvider) {
      getProviderEmailSettings(provider.providerId)
        .then((d) => { const s = d || defaultSettings(provider.providerId); setSettings(s); setOriginal(s); })
        .catch(() => { const s = defaultSettings(provider.providerId); setSettings(s); setOriginal(s); });
      return;
    }
    if (!application) return;
    getEmailSettings(application.applicationId)
      .then((d) => { const s = { ...(d || {}), applicationId: application.applicationId }; setSettings(s); setOriginal(s); })
      .catch(() => { const s = defaultSettings(0, application.applicationId); setSettings(s); setOriginal(s); });
  }, [application, isProvider, provider]);

  if (!application && !provider) return <div className="panel-header"><h2>Email settings</h2></div>;

  const set = (field, value) => setSettings((p) => ({ ...p, [field]: value }));

  const validate = () => {
    if (settings.enabled) {
      if (!settings.host.trim())      { toast('Host is required when email is enabled.', 'error'); return false; }
      if (!settings.fromEmail.trim()) { toast('From email is required when email is enabled.', 'error'); return false; }
      if (!settings.toEmail.trim())   { toast('To email is required when email is enabled.', 'error'); return false; }
    }
    return true;
  };

  const save = async () => {
    if (!validate()) return;
    if (original && JSON.stringify(settings) === JSON.stringify(original)) {
      toast('No changes detected — nothing to save.', 'warning');
      return;
    }
    try {
      if (isProvider) await saveProviderEmailSettings(provider.providerId, settings);
      else await saveEmailSettings(application.applicationId, settings);
      setOriginal(settings);
      toast('Email settings saved successfully.', 'success');
    } catch {
      toast('Failed to save email settings.', 'error');
    }
  };

  const reset = () => { if (original) setSettings(original); };
  const entityName = isProvider ? (provider.providerName || provider.providerCode) : application.applicationCode;

  const Toggle = ({ field }) => (
    <label className="toggle">
      <input
        type="checkbox"
        checked={settings[field]}
        onChange={(e) => set(field, e.target.checked)}
      />
      <span className="toggle__track" />
    </label>
  );

  return (
    <>
      <div className="panel-header">
        <h2>Email settings — {entityName}</h2>
      </div>
      <div style={{ padding: '16px 20px' }}>
        <div className="settings-form-grid">
          <div className="settings-row">
            <span className="settings-label">Enabled</span>
            <Toggle field="enabled" />
          </div>
          <div className="settings-row">
            <span className="settings-label">Host</span>
            <input value={settings.host} onChange={(e) => set('host', e.target.value)} placeholder="smtp.example.com" />
          </div>
          <div className="settings-row">
            <span className="settings-label">Port</span>
            <input type="number" value={settings.port} onChange={(e) => set('port', Number(e.target.value))} style={{ maxWidth: 120 }} />
          </div>
          <div className="settings-row">
            <span className="settings-label">Enable SSL</span>
            <Toggle field="enableSsl" />
          </div>
          <div className="settings-row">
            <span className="settings-label">From email</span>
            <input value={settings.fromEmail} onChange={(e) => set('fromEmail', e.target.value)} placeholder="sender@example.com" />
          </div>
          <div className="settings-row">
            <span className="settings-label">To email</span>
            <input value={settings.toEmail} onChange={(e) => set('toEmail', e.target.value)} placeholder="recipient@example.com" />
          </div>
          <div className="settings-row">
            <span className="settings-label">Username</span>
            <input value={settings.userName} onChange={(e) => set('userName', e.target.value)} />
          </div>
          <div className="settings-row">
            <span className="settings-label">Password</span>
            <input type="password" value={settings.password} onChange={(e) => set('password', e.target.value)} />
          </div>
          <div className="settings-row">
            <span className="settings-label">Send on success</span>
            <Toggle field="sendOnSuccess" />
          </div>
          <div className="settings-row">
            <span className="settings-label">Send on failure</span>
            <Toggle field="sendOnFailure" />
          </div>
        </div>
        <div className="form-actions" style={{ marginTop: 20 }}>
          <button type="button" className="primary" onClick={save}>Save email settings</button>
          <button type="button" className="secondary" onClick={reset}>Cancel</button>
          <button type="button" className="secondary" onClick={() => setSettings(defaultSettings(settings.providerId, settings.applicationId))}>Clear</button>
        </div>
      </div>
    </>
  );
}