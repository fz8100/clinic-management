import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { authApi } from '../api/authApi'

export interface User {
  userId: string
  email: string
  firstName: string
  lastName: string
  role: 'super_admin' | 'clinic_admin' | 'staff' | 'patient'
  clinicId?: string
  specialization?: string
  status: 'active' | 'inactive' | 'pending' | 'suspended'
  createdAt: string
  updatedAt: string
  lastActivity: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  loading: boolean
  sessionExpiry: number | null
  mfaRequired: boolean
  lastActivity: number
  initializing: boolean
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  loading: false,
  sessionExpiry: null,
  mfaRequired: false,
  lastActivity: Date.now(),
  initializing: true,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{
      user: User
      accessToken: string
      refreshToken: string
      expiresIn?: string
    }>) => {
      const { user, accessToken, refreshToken, expiresIn } = action.payload
      state.user = user
      state.accessToken = accessToken
      state.refreshToken = refreshToken
      state.isAuthenticated = true
      state.loading = false
      
      // Calculate session expiry
      const expiryTime = expiresIn ? 
        Date.now() + (parseInt(expiresIn.replace(/\D/g, '')) * 60 * 60 * 1000) : // Convert to ms
        Date.now() + (1 * 60 * 60 * 1000) // Default 1 hour
      
      state.sessionExpiry = expiryTime
      state.lastActivity = Date.now()

      // Store in localStorage for persistence
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem('user', JSON.stringify(user))
        localStorage.setItem('sessionExpiry', expiryTime.toString())
      }
    },
    
    updateTokens: (state, action: PayloadAction<{
      accessToken: string
      refreshToken: string
      expiresIn?: string
    }>) => {
      const { accessToken, refreshToken, expiresIn } = action.payload
      state.accessToken = accessToken
      state.refreshToken = refreshToken
      
      // Update session expiry
      const expiryTime = expiresIn ? 
        Date.now() + (parseInt(expiresIn.replace(/\D/g, '')) * 60 * 60 * 1000) :
        Date.now() + (1 * 60 * 60 * 1000)
      
      state.sessionExpiry = expiryTime
      state.lastActivity = Date.now()

      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem('sessionExpiry', expiryTime.toString())
      }
    },

    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload }
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(state.user))
        }
      }
    },

    updateActivity: (state) => {
      state.lastActivity = Date.now()
    },

    setMfaRequired: (state, action: PayloadAction<boolean>) => {
      state.mfaRequired = action.payload
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload
    },

    logout: (state) => {
      state.user = null
      state.accessToken = null
      state.refreshToken = null
      state.isAuthenticated = false
      state.loading = false
      state.sessionExpiry = null
      state.mfaRequired = false
      state.lastActivity = Date.now()
      state.initializing = false

      // Clear localStorage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('user')
        localStorage.removeItem('sessionExpiry')
      }
    },

    checkSession: (state) => {
      if (typeof window !== 'undefined') {
        const accessToken = localStorage.getItem('accessToken')
        const refreshToken = localStorage.getItem('refreshToken')
        const userStr = localStorage.getItem('user')
        const sessionExpiry = localStorage.getItem('sessionExpiry')

        if (accessToken && refreshToken && userStr && sessionExpiry) {
          const expiryTime = parseInt(sessionExpiry)
          const now = Date.now()

          // Check if session is still valid (with 5 minute buffer for refresh)
          if (expiryTime > now + (5 * 60 * 1000)) {
            state.accessToken = accessToken
            state.refreshToken = refreshToken
            state.user = JSON.parse(userStr)
            state.isAuthenticated = true
            state.sessionExpiry = expiryTime
          } else {
            // Session expired, clear state
            authSlice.caseReducers.logout(state)
          }
        }
      }
      // Mark initialization as complete
      state.initializing = false
    },
  },
  
  extraReducers: (builder) => {
    // Login
    builder.addMatcher(
      authApi.endpoints.login.matchPending,
      (state) => {
        state.loading = true
      }
    )
    
    builder.addMatcher(
      authApi.endpoints.login.matchFulfilled,
      (state, action) => {
        const { user, accessToken, refreshToken, expiresIn } = action.payload
        authSlice.caseReducers.setCredentials(state, {
          type: 'auth/setCredentials',
          payload: { user, accessToken, refreshToken, expiresIn }
        })
      }
    )
    
    builder.addMatcher(
      authApi.endpoints.login.matchRejected,
      (state) => {
        state.loading = false
        state.isAuthenticated = false
      }
    )

    // Logout
    builder.addMatcher(
      authApi.endpoints.logout.matchFulfilled,
      (state) => {
        authSlice.caseReducers.logout(state)
      }
    )

    // Refresh token
    builder.addMatcher(
      authApi.endpoints.refreshToken.matchFulfilled,
      (state, action) => {
        const { accessToken, refreshToken, expiresIn } = action.payload
        authSlice.caseReducers.updateTokens(state, {
          type: 'auth/updateTokens',
          payload: { accessToken, refreshToken, expiresIn }
        })
      }
    )

    // Profile update
    builder.addMatcher(
      authApi.endpoints.getProfile.matchFulfilled,
      (state, action) => {
        if (action.payload.user) {
          state.user = action.payload.user
          if (typeof window !== 'undefined') {
            localStorage.setItem('user', JSON.stringify(action.payload.user))
          }
        }
      }
    )
  },
})

export const {
  setCredentials,
  updateTokens,
  updateUser,
  updateActivity,
  setMfaRequired,
  setLoading,
  logout,
  checkSession,
} = authSlice.actions

export default authSlice.reducer

// Selectors
export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated
export const selectAccessToken = (state: { auth: AuthState }) => state.auth.accessToken
export const selectRefreshToken = (state: { auth: AuthState }) => state.auth.refreshToken
export const selectAuthLoading = (state: { auth: AuthState }) => state.auth.loading
export const selectSessionExpiry = (state: { auth: AuthState }) => state.auth.sessionExpiry
export const selectMfaRequired = (state: { auth: AuthState }) => state.auth.mfaRequired
export const selectUserRole = (state: { auth: AuthState }) => state.auth.user?.role
export const selectUserClinic = (state: { auth: AuthState }) => state.auth.user?.clinicId
export const selectAuthInitializing = (state: { auth: AuthState }) => state.auth.initializing