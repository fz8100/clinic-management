'use client'

import React, { createContext, useContext, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { checkSession, selectIsAuthenticated, selectCurrentUser } from '@/store/slices/authSlice'

interface AuthContextType {
  isAuthenticated: boolean
  user: any
  checkAuthState: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const user = useAppSelector(selectCurrentUser)

  const checkAuthState = () => {
    dispatch(checkSession())
  }

  useEffect(() => {
    checkAuthState()
  }, [])

  const value = {
    isAuthenticated,
    user,
    checkAuthState,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}