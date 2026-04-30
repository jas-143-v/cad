import { useLocation, useNavigate } from 'react-router-dom';
import './Sidebar.css';

const links = [
  { id: '/',              label: 'Dashboard',        icon: '◈', section: 'Main' },
  { id: '/applications',  label: 'Applications',     icon: '▦' },
  { id: '/providers',     label: 'Providers',        icon: '⬡' },
  { id: '/provider-detail', label: 'Provider Settings', icon: '⚙', section: 'Settings' },
  { id: '/settings',      label: 'App Settings',     icon: '⊞' },
];

export default function Sidebar({ application, provider }) {
  const navigate    = useNavigate();
  const { pathname } = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">⚡</div>
        <div className="sidebar-brand-text">
          <div className="sidebar-brand-name">CAD Settings</div>
          <div className="sidebar-brand-sub">Configuration Manager</div>
        </div>
      </div>

      <nav>
        {links.map((link) => (
          <div key={link.id}>
            {link.section && (
              <div className="sidebar-section">{link.section}</div>
            )}
            <button
              className={pathname === link.id ? 'active' : ''}
              onClick={() => navigate(link.id)}
            >
              <span className="sidebar-icon">{link.icon}</span>
              {link.label}
            </button>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-app-pill">
          <div className="sidebar-app-label">Active Context</div>
          <div className="sidebar-app-value">
            {application ? application.applicationCode : '—'}
          </div>
          {provider && (
            <div className="sidebar-prov-value">{provider.providerCode}</div>
          )}
        </div>
      </div>
    </aside>
  );
}