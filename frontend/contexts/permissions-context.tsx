"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCurrentUser, selectUserRole } from '@/store/slices/authSlice';

interface PermissionsContextType {
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
  userPermissions: string[];
  userRole: string | null;
  isAdmin: boolean;
  canRead: (resource: string) => boolean;
  canWrite: (resource: string) => boolean;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

interface PermissionsProviderProps {
  children: ReactNode;
}

export const PermissionsProvider: React.FC<PermissionsProviderProps> = ({ children }) => {
  const user = useAppSelector(selectCurrentUser);
  const userRole = useAppSelector(selectUserRole);
  
  const userPermissions = user?.permissions || [];
  const isAdmin = userRole === 'super_admin' || userRole === 'clinic_admin';

  const hasPermission = (permission: string): boolean => {
    // Admins have all permissions
    if (isAdmin) return true;
    
    // Check if user has specific permission
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    // Admins have all permissions
    if (isAdmin) return true;
    
    // Check if user has any of the specified permissions
    return permissions.some(permission => userPermissions.includes(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    // Admins have all permissions
    if (isAdmin) return true;
    
    // Check if user has all of the specified permissions
    return permissions.every(permission => userPermissions.includes(permission));
  };

  const hasRole = (role: string): boolean => {
    return userRole === role;
  };

  const hasAnyRole = (roles: string[]): boolean => {
    return userRole ? roles.includes(userRole) : false;
  };

  const canRead = (resource: string): boolean => {
    return hasAnyPermission([`${resource}:read`, `${resource}:write`]);
  };

  const canWrite = (resource: string): boolean => {
    return hasPermission(`${resource}:write`);
  };

  const contextValue: PermissionsContextType = {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
    userPermissions,
    userRole,
    isAdmin,
    canRead,
    canWrite,
  };

  return (
    <PermissionsContext.Provider value={contextValue}>
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = (): PermissionsContextType => {
  const context = useContext(PermissionsContext);
  
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  
  return context;
};

// Convenience hooks for common use cases
export const useCanRead = (resource: string) => {
  const { canRead } = usePermissions();
  return canRead(resource);
};

export const useCanWrite = (resource: string) => {
  const { canWrite } = usePermissions();
  return canWrite(resource);
};

export const useIsAdmin = () => {
  const { isAdmin } = usePermissions();
  return isAdmin;
};

export const useHasRole = (role: string) => {
  const { hasRole } = usePermissions();
  return hasRole(role);
};

export const useHasPermission = (permission: string) => {
  const { hasPermission } = usePermissions();
  return hasPermission(permission);
};