import { useAppSelector } from '@/hooks/redux';
import { selectUserRole, selectUserClinic } from '@/store/slices/authSlice';

// Permission mapping for different user roles
const ROLE_PERMISSIONS = {
  super_admin: {
    staff: { read: true, write: true, manage: true },
    patients: { read: true, write: true, manage: true },
    appointments: { read: true, write: true, manage: true },
    inventory: { read: true, write: true, manage: true },
    invoices: { read: true, write: true, manage: true },
    payments: { read: true, write: true, manage: true },
    expenses: { read: true, write: true, manage: true },
  },
  clinic_admin: {
    staff: { read: true, write: true, manage: true },
    patients: { read: true, write: true, manage: true },
    appointments: { read: true, write: true, manage: true },
    inventory: { read: true, write: true, manage: true },
    invoices: { read: true, write: true, manage: true },
    payments: { read: true, write: true, manage: true },
    expenses: { read: true, write: true, manage: true },
  },
  staff: {
    staff: { read: false, write: false, manage: false },
    patients: { read: true, write: true, manage: false },
    appointments: { read: true, write: true, manage: false },
    inventory: { read: false, write: false, manage: false },
    invoices: { read: false, write: false, manage: false },
    payments: { read: false, write: false, manage: false },
    expenses: { read: false, write: false, manage: false },
  },
  patient: {
    staff: { read: false, write: false, manage: false },
    patients: { read: false, write: false, manage: false },
    appointments: { read: true, write: false, manage: false },
    inventory: { read: false, write: false, manage: false },
    invoices: { read: false, write: false, manage: false },
    payments: { read: false, write: false, manage: false },
    expenses: { read: false, write: false, manage: false },
  },
} as const;

type Resource = keyof typeof ROLE_PERMISSIONS.super_admin;
type Permission = keyof typeof ROLE_PERMISSIONS.super_admin.staff;

export const usePermissions = () => {
  const userRole = useAppSelector(selectUserRole);
  
  const hasPermission = (resource: Resource, permission: Permission): boolean => {
    if (!userRole || !(userRole in ROLE_PERMISSIONS)) return false;
    return ROLE_PERMISSIONS[userRole as keyof typeof ROLE_PERMISSIONS][resource][permission];
  };

  return { hasPermission };
};

export const useOptimizedQueryParams = () => {
  const userRole = useAppSelector(selectUserRole);
  const clinicId = useAppSelector(selectUserClinic);
  const { hasPermission } = usePermissions();

  const getQueryConfig = (resource: Resource) => {
    const canRead = hasPermission(resource, 'read');
    const isAdmin = ['super_admin', 'clinic_admin'].includes(userRole || '');
    
    return {
      // Skip query entirely if user lacks permission
      skip: !canRead || !clinicId,
      
      // Different cache strategies per role
      keepUnusedDataFor: isAdmin ? 300 : 60, // 5min admin, 1min others
      
      // Refetch behavior based on role
      refetchOnFocus: isAdmin,
      refetchOnReconnect: isAdmin,
      
      // Stale time optimization
      staleTime: isAdmin ? 30 * 1000 : 5 * 60 * 1000, // 30s admin, 5min others
      
      // Role-specific parameters
      queryParams: {
        clinicId: clinicId || undefined,
        includeDetails: isAdmin,
        currentUserOnly: userRole === 'staff' && resource === 'appointments',
        limit: isAdmin ? 50 : 10, // Admins can handle more data
      }
    };
  };

  return { getQueryConfig };
};