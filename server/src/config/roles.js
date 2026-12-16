export const STAFF_ROLES = [
  'SUPER_ADMIN',
  'INVENTORY_MANAGER',
  'SALES_MANAGER',
  'PRODUCTION_MANAGER',
  'QUALITY_INSPECTOR',
  'DELIVERY_MANAGER',
];

export const ROLE_DEFINITIONS = {
  SUPER_ADMIN: {
    name: 'Super Admin',
    description: 'Full unrestricted access to all factory modules, users, and system settings.',
    permissions: ['*'],
  },
  INVENTORY_MANAGER: {
    name: 'Inventory Manager',
    description: 'Manage warehouse inventory, stock movements, products, categories, and stock alerts.',
    permissions: [
      'dashboard:read',
      'inventory:read',
      'inventory:write',
      'products:read',
      'products:write',
      'reports:read',
      'notifications:read',
      'notifications:write',
    ],
  },
  SALES_MANAGER: {
    name: 'Sales Manager',
    description: 'Manage customer orders, quotations, manufacturing requests, customers, and messages.',
    permissions: [
      'dashboard:read',
      'orders:read',
      'orders:write',
      'manufacturing:read',
      'manufacturing:write',
      'customers:read',
      'messages:read',
      'messages:write',
      'products:read',
      'inventory:read',
      'reports:read',
      'notifications:read',
      'notifications:write',
    ],
  },
  PRODUCTION_MANAGER: {
    name: 'Production Manager',
    description: 'Manage production orders, stages, materials, and manufacturing requests.',
    permissions: [
      'dashboard:read',
      'manufacturing:read',
      'manufacturing:write',
      'production:read',
      'production:write',
      'quality:read',
      'inventory:read',
      'reports:read',
      'notifications:read',
      'notifications:write',
    ],
  },
  QUALITY_INSPECTOR: {
    name: 'Quality Inspector',
    description: 'Perform quality inspections, record defects, manage rework, and approve batches.',
    permissions: [
      'dashboard:read',
      'quality:read',
      'quality:write',
      'production:read',
      'orders:read',
      'reports:read',
      'notifications:read',
      'notifications:write',
    ],
  },
  DELIVERY_MANAGER: {
    name: 'Delivery Manager',
    description: 'Manage shipments, delivery schedules, tracking numbers, and delivery completion.',
    permissions: [
      'dashboard:read',
      'deliveries:read',
      'deliveries:write',
      'orders:read',
      'orders:write',
      'reports:read',
      'notifications:read',
      'notifications:write',
    ],
  },
  CUSTOMER: {
    name: 'Customer',
    description: 'Browse catalog, place finished-product orders, and submit custom manufacturing requests.',
    permissions: [
      'customer:profile',
      'customer:orders',
      'customer:manufacturing',
    ],
  },
};

export function hasPermission(roleCode, rolePermissions, requiredPermission) {
  if (roleCode === 'SUPER_ADMIN') return true;
  const perms = Array.isArray(rolePermissions)
    ? rolePermissions
    : ROLE_DEFINITIONS[roleCode]?.permissions || [];
  return perms.includes('*') || perms.includes(requiredPermission);
}
