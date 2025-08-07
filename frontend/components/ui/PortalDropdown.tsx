'use client'

import React, { forwardRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

interface DropdownPosition {
  top: number
  right: number
}

interface PortalDropdownProps {
  isOpen: boolean
  position: DropdownPosition | null
  children: React.ReactNode
  className?: string
  width?: string | number
  maxHeight?: string | number
  animate?: boolean
  zIndex?: number
}

export const PortalDropdown = forwardRef<HTMLDivElement, PortalDropdownProps>(
  ({
    isOpen,
    position,
    children,
    className = '',
    width = '320px',
    maxHeight = '400px',
    animate = true,
    zIndex = 9999
  }, ref) => {
    // Don't render if not open, no position, or not in browser
    if (!isOpen || !position || typeof window === 'undefined') {
      return null
    }

    const dropdownElement = (
      <div
        ref={ref}
        className={cn(
          // Base styles
          'bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60',
          // Animation
          animate && 'animate-in slide-in-from-top-2 duration-200',
          // Custom styles
          className
        )}
        style={{
          position: 'fixed',
          top: `${position.top}px`,
          right: `${position.right}px`,
          width: typeof width === 'number' ? `${width}px` : width,
          maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
          zIndex,
          // Performance optimizations
          willChange: 'transform, opacity',
          backfaceVisibility: 'hidden',
          // Ensure dropdown is always visible
          minWidth: '200px',
          maxWidth: '90vw'
        }}
      >
        {children}
      </div>
    )

    return createPortal(dropdownElement, document.body)
  }
)

PortalDropdown.displayName = 'PortalDropdown'

// Helper component for dropdown sections
export const DropdownSection = forwardRef<HTMLDivElement, {
  children: React.ReactNode
  className?: string
  padding?: boolean
}>(({ children, className = '', padding = true }, ref) => (
  <div
    ref={ref}
    className={cn(
      padding && 'p-5',
      'border-b border-gray-200/60 last:border-b-0',
      className
    )}
  >
    {children}
  </div>
))

DropdownSection.displayName = 'DropdownSection'

// Helper component for dropdown items
export const DropdownItem = forwardRef<HTMLButtonElement, {
  children: React.ReactNode
  onClick?: () => void
  icon?: React.ReactNode
  className?: string
  variant?: 'default' | 'danger'
  disabled?: boolean
}>(({ children, onClick, icon, className = '', variant = 'default', disabled = false }, ref) => (
  <button
    ref={ref}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      // Base styles
      'w-full text-left px-4 py-3 flex items-center space-x-3 transition-colors group',
      // Hover states
      variant === 'default' && 'text-gray-700 hover:bg-gray-50/80',
      variant === 'danger' && 'text-red-600 hover:bg-red-50/80',
      // Disabled state
      disabled && 'opacity-50 cursor-not-allowed',
      className
    )}
  >
    {icon && (
      <div className={cn(
        'w-8 h-8 rounded-xl flex items-center justify-center transition-colors',
        variant === 'default' && 'bg-gray-100 group-hover:bg-cyan-100',
        variant === 'danger' && 'bg-red-100 group-hover:bg-red-200',
        disabled && 'bg-gray-100'
      )}>
        {icon}
      </div>
    )}
    <span className="font-medium flex-1">{children}</span>
  </button>
))

DropdownItem.displayName = 'DropdownItem'

export default PortalDropdown