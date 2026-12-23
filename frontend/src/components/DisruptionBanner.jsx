import { useState } from 'react';

const SEVERITY_LABEL = {
  critical: 'Critical Notice',
  warning: 'Service Advisory',
  info: 'Terminal Info',
};

export default function DisruptionBanner({ disruptions = [] }) {
  const [collapsed, setCollapsed] = useState(false);

  if (!disruptions.length) return null;

  return (
    <section className="disruption-banner" aria-label="Service disruption notices">
      <div className="disruption-header">
        <div>
          <strong>Service Disruption Notices ({disruptions.length})</strong>
          <span className="disruption-sub">
            Live operational advisories from the supplied schedule dataset
          </span>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? 'Show Notices' : 'Hide Notices'}
        </button>
      </div>

      {!collapsed && (
        <div className="disruption-list">
          {disruptions.map((d) => (
            <div key={d._id} className={`disruption-item severity-${d.severity}`}>
              <div className="disruption-item-top">
                <span className={`pill pill-severity-${d.severity}`}>
                  {SEVERITY_LABEL[d.severity] || 'Notice'}
                </span>
                <span className="disruption-route">{d.route}</span>
                <strong>{d.title}</strong>
              </div>
              <p className="disruption-msg">{d.message}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
