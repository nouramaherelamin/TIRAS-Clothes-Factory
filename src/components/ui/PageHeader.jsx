import React from 'react';

const PageHeader = ({ eyebrow, title, subtitle, actions }) => (
  <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
    <div>
      {eyebrow && (
        <div
          className="text-uppercase fw-bold mb-1"
          style={{ fontSize: 'var(--z7-text-xs)', letterSpacing: '0.1em', color: 'var(--z7-primary)' }}
        >
          {eyebrow}
        </div>
      )}
      <h4 className="fw-bold mb-1 text-dark">{title}</h4>
      {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
    </div>
    {actions && <div className="d-flex flex-wrap align-items-center gap-2">{actions}</div>}
  </div>
);

export default PageHeader;
