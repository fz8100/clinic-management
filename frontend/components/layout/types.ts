// Layout Component Types
export interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  permissions?: string[]; // Optional permissions for staff access
  badge?: string;
}