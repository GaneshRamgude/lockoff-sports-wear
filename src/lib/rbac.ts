export const ADMIN_ROLES = ['SUPER_ADMIN', 'PRODUCT_MANAGER', 'INVENTORY_MANAGER', 'ORDER_MANAGER', 'MARKETING_MANAGER', 'CONTENT_EDITOR', 'CUSTOMER_SUPPORT', 'FINANCE_MANAGER', 'ANALYST'] as const;
export type AdminRole = typeof ADMIN_ROLES[number];
export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin', PRODUCT_MANAGER: 'Product Manager', INVENTORY_MANAGER: 'Inventory Manager',
  ORDER_MANAGER: 'Order Manager', MARKETING_MANAGER: 'Marketing Manager', CONTENT_EDITOR: 'Content Editor',
  CUSTOMER_SUPPORT: 'Customer Support', FINANCE_MANAGER: 'Finance Manager', ANALYST: 'Analyst',
};
export type Permission = string;
const permissions: Record<Exclude<AdminRole, 'SUPER_ADMIN'>, readonly string[]> = {
  PRODUCT_MANAGER: ['products:read', 'products', 'size_charts'],
  INVENTORY_MANAGER: ['products:read', 'inventory'],
  ORDER_MANAGER: ['orders:read', 'orders', 'returns'],
  MARKETING_MANAGER: ['marketing'],
  CONTENT_EDITOR: ['pages', 'media'],
  CUSTOMER_SUPPORT: ['customers:read', 'orders:read', 'tickets'],
  FINANCE_MANAGER: ['reports', 'orders:read'],
  ANALYST: ['reports'],
};
export function isAdminRole(role: string): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}
export function hasPermission(role: string, permission: Permission): boolean {
  if (!isAdminRole(role)) return false;
  if (role === 'SUPER_ADMIN') return true;
  return permissions[role].includes(permission);
}
