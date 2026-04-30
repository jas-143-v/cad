import { useNavigate } from 'react-router-dom';

function getWizardStep(application, provider) {
  if (!application) {
    return {
      step: 1,
      title: 'Step 1 — Select an application',
      desc: 'Go to Applications and select the application you want to configure.',
      action: '/applications',
      label: 'Go to Applications',
    };
  }
  if (!provider) {
    return {
      step: 2,
      title: 'Step 2 — Select a provider',
      desc: `Application "${application.applicationCode}" is selected. Now go to Providers and pick a provider to configure.`,
      action: '/providers',
      label: 'Go to Providers',
    };
  }
  return {
    step: 3,
    title: 'Step 3 — Configure provider settings',
    desc: `Both "${application.applicationCode}" and provider "${provider.providerCode}" are selected. Open Provider Settings to manage folders, procedures, field mappings, email, retry and more.`,
    action: '/provider-detail',
    label: 'Open Provider Settings',
  };
}

export default function Dashboard({ application, provider }) {
  const navigate = useNavigate();
  const wizard = getWizardStep(application, provider);

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of your CAD configuration</p>
        </div>
      </header>

      {/* KPI row */}
      <div className="cards-grid">
        <div className="card">
          <div className="card__label">Selected Application</div>
          <div className="card__value">
            {application
              ? application.applicationCode
              : <span className="card__empty">None</span>}
          </div>
          {application && <div className="card__sub">{application.applicationName}</div>}
        </div>

        <div className="card">
          <div className="card__label">Selected Provider</div>
          <div className="card__value">
            {provider
              ? provider.providerCode
              : <span className="card__empty">None</span>}
          </div>
          {provider && (
            <div className="card__sub">{provider.identificationPath || 'No path configured'}</div>
          )}
        </div>

        <div className="card card--highlight">
          <div className="card__label">Next step</div>
          <div className="card__value" style={{ fontSize: 14, color: 'var(--indigo-300)' }}>
            {['', 'Select App', 'Select Provider', 'Configure'][wizard.step]}
          </div>
          <div className="card__desc">{wizard.title}</div>
        </div>
      </div>

      {/* Wizard */}
      <div className="wizard-card">
        <div className="wizard-steps">
          <div className={`wstep ${wizard.step > 1 ? 'done' : wizard.step === 1 ? 'active' : ''}`}>
            <div className="wstep-num">{wizard.step > 1 ? '✓' : '1'}</div>
            <div className="wstep-label">Application</div>
          </div>
          <div className="wstep-line" />
          <div className={`wstep ${wizard.step > 2 ? 'done' : wizard.step === 2 ? 'active' : ''}`}>
            <div className="wstep-num">{wizard.step > 2 ? '✓' : '2'}</div>
            <div className="wstep-label">Provider</div>
          </div>
          <div className="wstep-line" />
          <div className={`wstep ${wizard.step === 3 ? 'active' : ''}`}>
            <div className="wstep-num">3</div>
            <div className="wstep-label">Configure</div>
          </div>
        </div>

        <p className="wizard-body">
          {application && <><strong>{application.applicationCode}</strong>{' '}</>}
          {wizard.desc}
        </p>

        <button
          type="button"
          className="primary"
          onClick={() => navigate(wizard.action)}
        >
          {wizard.label} →
        </button>
      </div>

      {/* Quick actions */}
      <div className="panel">
        <div className="panel-header"><h2>Quick actions</h2></div>
        <div className="quick-actions">
          {[
            { icon: '▦', title: 'Manage Applications', sub: 'Add, edit or delete applications', path: '/applications' },
            { icon: '⬡', title: 'Manage Providers',    sub: 'Configure provider list',          path: '/providers' },
            { icon: '⚙', title: 'Provider Settings',   sub: 'Folders, procedures, mappings',    path: '/provider-detail' },
          ].map((qa) => (
            <div
              key={qa.path}
              className="qa-item"
              role="button"
              tabIndex={0}
              onClick={() => navigate(qa.path)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(qa.path)}
            >
              <div className="qa-icon">{qa.icon}</div>
              <div className="qa-title">{qa.title}</div>
              <div className="qa-sub">{qa.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}