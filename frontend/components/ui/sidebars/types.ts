// Unified Sidebar Types

export interface BaseSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  type?: 'sheet' | 'dialog';
  showCloseButton?: boolean;
  className?: string;
}