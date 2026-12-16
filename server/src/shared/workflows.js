/**
 * Explicit business state-transition definitions for Z7 Clothes Factory.
 * Enforces valid lifecycle transitions and prevents illegal state jumps.
 */

export const ORDER_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'QUALITY_CHECK', 'CANCELLED'],
  PROCESSING: ['QUALITY_CHECK', 'READY_FOR_DELIVERY', 'CANCELLED'],
  QUALITY_CHECK: ['READY_FOR_DELIVERY', 'PROCESSING', 'CANCELLED'],
  READY_FOR_DELIVERY: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
};

export const MANUFACTURING_TRANSITIONS = {
  SUBMITTED: ['UNDER_REVIEW', 'QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL', 'REJECTED', 'CANCELLED'],
  UNDER_REVIEW: ['QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL', 'REJECTED', 'CANCELLED'],
  QUOTATION_SENT: ['AWAITING_CUSTOMER_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED'],
  AWAITING_CUSTOMER_APPROVAL: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['IN_PRODUCTION', 'CANCELLED'],
  IN_PRODUCTION: ['QUALITY_CHECK', 'COMPLETED'],
  QUALITY_CHECK: ['IN_PRODUCTION', 'COMPLETED'],
  COMPLETED: ['DELIVERED'],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const PRODUCTION_STAGES = [
  'PLANNING',
  'MATERIAL_PREPARATION',
  'CUTTING',
  'SEWING',
  'FINISHING',
  'QUALITY_INSPECTION',
  'COMPLETED',
];

export function isValidOrderTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return true;
  const allowed = ORDER_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function isValidManufacturingTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return true;
  const allowed = MANUFACTURING_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}
