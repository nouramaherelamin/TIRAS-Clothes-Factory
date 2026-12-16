import React from 'react';

export const LoadingState = ({ message = 'Loading...' }) => (
  <div className="py-5 text-center text-muted" role="status" aria-live="polite">
    <div
      className="spinner-border spinner-border-sm me-2"
      style={{ color: 'var(--z7-primary)' }}
      aria-hidden="true"
    />
    <span className="small">{message}</span>
  </div>
);

export const EmptyState = ({ title = 'No records found', description, action }) => (
  <div className="bg-white p-5 rounded border text-center">
    <h6 className="fw-bold text-dark mb-1">{title}</h6>
    {description && <p className="small text-muted mb-3">{description}</p>}
    {action}
  </div>
);

export const ErrorBanner = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div className="alert alert-danger d-flex justify-content-between align-items-center py-2 mb-3" role="alert">
      <span className="small">{message}</span>
      {onDismiss && (
        <button type="button" className="btn-close btn-sm" aria-label="Dismiss error" onClick={onDismiss} />
      )}
    </div>
  );
};
