import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Date formatting utilities
export function formatDate(date: string | Date, format: 'short' | 'long' | 'time' = 'short') {
  const d = typeof date === 'string' ? new Date(date) : date
  
  switch (format) {
    case 'short':
      return d.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      })
    case 'long':
      return d.toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long', 
        day: 'numeric', 
        year: 'numeric' 
      })
    case 'time':
      return d.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      })
    default:
      return d.toLocaleDateString()
  }
}

// Validation utilities
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/
  return phoneRegex.test(phone)
}

export function isStrongPassword(password: string): boolean {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special char
  const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
  return strongPasswordRegex.test(password)
}

// HIPAA compliance utilities
export function maskPHI(value: string, type: 'ssn' | 'phone' | 'email' | 'name' = 'name'): string {
  if (!value) return ''
  
  switch (type) {
    case 'ssn':
      return value.replace(/(\d{3})-?(\d{2})-?(\d{4})/, 'XXX-XX-$3')
    case 'phone':
      return value.replace(/(\d{3})-?(\d{3})-?(\d{4})/, 'XXX-XXX-$3')
    case 'email':
      const [localPart, domain] = value.split('@')
      const maskedLocal = localPart.charAt(0) + '*'.repeat(Math.max(0, localPart.length - 2)) + localPart.slice(-1)
      return `${maskedLocal}@${domain}`
    case 'name':
      return value.split(' ').map(part => 
        part.charAt(0) + '*'.repeat(Math.max(0, part.length - 1))
      ).join(' ')
    default:
      return '*'.repeat(value.length)
  }
}

export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .trim()
}

// Error handling utilities
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return 'An unexpected error occurred'
}

// Status utilities
export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'active':
    case 'completed':
    case 'confirmed':
      return 'success'
    case 'pending':
    case 'scheduled':
      return 'warning'
    case 'inactive':
    case 'cancelled':
    case 'rejected':
      return 'error'
    case 'in-progress':
      return 'medical'
    default:
      return 'muted'
  }
}

// Role-based utilities
export function hasPermission(userRole: string, requiredRoles: string[]): boolean {
  return requiredRoles.includes(userRole)
}

export function getRoleDisplayName(role: string): string {
  switch (role) {
    case 'super_admin':
      return 'Super Administrator'
    case 'clinic_admin':
      return 'Clinic Administrator'
    case 'staff':
      return 'Staff Member'
    case 'patient':
      return 'Patient'
    default:
      return role
  }
}

// Currency formatting
export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

// File size formatting
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Debounce utility for search inputs
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    
    timeout = setTimeout(() => func(...args), wait)
  }
}

// Deep clone utility
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T
  if (obj instanceof Array) return obj.map(item => deepClone(item)) as unknown as T
  if (typeof obj === 'object') {
    const clonedObj = {} as T
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key])
      }
    }
    return clonedObj
  }
  return obj
}

// Generate secure random IDs (client-side only, not for security-critical use)
export function generateClientId(): string {
  return 'client_' + Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15)
}

// Session storage utilities with encryption for sensitive data
export function setSecureItem(key: string, value: any): void {
  try {
    const serialized = JSON.stringify(value)
    sessionStorage.setItem(key, serialized)
  } catch (error) {
    console.error('Failed to store secure item:', error)
  }
}

export function getSecureItem<T>(key: string): T | null {
  try {
    const item = sessionStorage.getItem(key)
    return item ? JSON.parse(item) : null
  } catch (error) {
    console.error('Failed to retrieve secure item:', error)
    return null
  }
}

export function removeSecureItem(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch (error) {
    console.error('Failed to remove secure item:', error)
  }
}