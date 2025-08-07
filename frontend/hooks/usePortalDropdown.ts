import { useState, useRef, useEffect, useCallback, useMemo } from 'react'

interface DropdownPosition {
  top: number
  right: number
}

interface UsePortalDropdownOptions {
  onToggle?: (isOpen: boolean) => void
  closeOnScroll?: boolean
  repositionOnResize?: boolean
}

export function usePortalDropdown(options: UsePortalDropdownOptions = {}) {
  const {
    onToggle,
    closeOnScroll = false,
    repositionOnResize = true
  } = options

  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState<DropdownPosition | null>(null)
  const triggerRef = useRef<HTMLElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Memoized position calculation to avoid unnecessary recalculations
  const calculatePosition = useCallback((): DropdownPosition => {
    if (!triggerRef.current || typeof window === 'undefined') {
      return { top: 0, right: 0 }
    }
    
    const rect = triggerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    
    return {
      top: rect.bottom + 12, // 12px gap below trigger
      right: viewportWidth - rect.right, // Distance from right edge
    }
  }, [])

  // Optimized toggle handler
  const toggle = useCallback(() => {
    const newIsOpen = !isOpen
    
    if (newIsOpen) {
      const newPosition = calculatePosition()
      setPosition(newPosition)
    }
    
    setIsOpen(newIsOpen)
    onToggle?.(newIsOpen)
  }, [isOpen, calculatePosition, onToggle])

  // Optimized close handler
  const close = useCallback(() => {
    setIsOpen(false)
    onToggle?.(false)
  }, [onToggle])

  // Memoized click outside handler to prevent unnecessary re-renders
  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (!isOpen) return
    
    const target = event.target as Node
    const clickedTrigger = triggerRef.current?.contains(target)
    const clickedDropdown = dropdownRef.current?.contains(target)
    
    if (!clickedTrigger && !clickedDropdown) {
      close()
    }
  }, [isOpen, close])

  // Memoized reposition handler
  const handleReposition = useCallback(() => {
    if (!isOpen) return
    
    if (closeOnScroll) {
      close()
    } else if (repositionOnResize) {
      const newPosition = calculatePosition()
      setPosition(newPosition)
    }
  }, [isOpen, closeOnScroll, repositionOnResize, close, calculatePosition])

  // Effect for click outside detection
  useEffect(() => {
    if (!isOpen) return

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, handleClickOutside])

  // Effect for window events
  useEffect(() => {
    if (!isOpen) return

    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)

    return () => {
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [isOpen, handleReposition])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setIsOpen(false)
      setPosition(null)
    }
  }, [])

  return {
    isOpen,
    position,
    triggerRef,
    dropdownRef,
    toggle,
    close,
    // For advanced use cases
    setPosition: useCallback((pos: DropdownPosition) => setPosition(pos), [])
  }
}