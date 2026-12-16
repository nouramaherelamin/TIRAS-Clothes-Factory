import React from 'react';

const TONE_MAP = {
  // Positive / Complete
  IN_STOCK: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  DELIVERED: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  COMPLETED: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  PASSED: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  APPROVED: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  ACCEPTED: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  PAID: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },
  ACTIVE: { bg: 'var(--z7-success-bg)', fg: 'var(--z7-success-fg)' },

  // Warning / Pending
  LOW_STOCK: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  PENDING: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  SUBMITTED: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  AWAITING_CUSTOMER_APPROVAL: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  REQUIRES_REWORK: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  ON_HOLD: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },
  PARTIAL: { bg: 'var(--z7-warning-bg)', fg: 'var(--z7-warning-fg)' },

  // Danger / Critical
  OUT_OF_STOCK: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },
  CANCELLED: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },
  FAILED: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },
  REJECTED: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },
  DELAYED: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },
  CRITICAL: { bg: 'var(--z7-danger-bg)', fg: 'var(--z7-danger-fg)' },

  // Info / In Progress
  OVERSTOCK: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  CONFIRMED: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  PROCESSING: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  IN_PRODUCTION: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  IN_PROGRESS: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  DISPATCHED: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  SHIPPED: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  READY_FOR_DELIVERY: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
  QUOTATION_SENT: { bg: 'var(--z7-info-bg)', fg: 'var(--z7-info-fg)' },
};

const StatusBadge = ({ status, label }) => {
  const key = String(status || '').toUpperCase();
  const tone = TONE_MAP[key] || { bg: 'var(--z7-neutral-bg)', fg: 'var(--z7-neutral-fg)' };
  return (
    <span
      className="z7-status-badge"
      style={{ backgroundColor: tone.bg, color: tone.fg }}
    >
      {label || key.replace(/_/g, ' ')}
    </span>
  );
};

export default StatusBadge;
