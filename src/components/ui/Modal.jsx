import React, { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

const Modal = ({ open, title, subtitle, onClose, maxWidth = '520px', children }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(26, 3, 3, 0.55)',
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        className="bg-white rounded shadow-lg"
        style={{ width: '100%', maxWidth, maxHeight: '90vh', overflowY: 'auto', padding: '1.5rem' }}
      >
        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0">{title}</h5>
            {subtitle && <p className="small text-muted mb-0 mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-link text-muted p-1"
            aria-label="Close modal"
          >
            <FiX size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default Modal;
