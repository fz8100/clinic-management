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
  phoneNumber?: string // Decrypted phone number for staff
  department?: string // Decrypted department for staff
  staffRole?: string // Decrypted staff role for staff
  bio?: string // Decrypted bio for staff
  permissions?: string[] // Add permissions field for staff users
  status: 'active' | 'inactive' | 'pending' | 'suspended'
  createdAt: string
  updatedAt: string
  lastActivity: string
  // 🚀 NEW: Integrated image data
  profileImage: {
    hasImage: boolean;
    imageUrl: string | null;
    s3Key: string | null;
    expiresAt: string | null;
  };
  // Legacy fields for backward compatibility
  profileImageS3Key?: string;
  profileImageUrl?: string;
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

      // Redux Persist will handle persistence automatically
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

      // Redux Persist will handle persistence automatically
    },

    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload }
        
        // Redux Persist will handle persistence automatically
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

      // Redux Persist will handle clearing persisted state automatically
    },

    checkSession: (state) => {
      // With Redux Persist, auth state is automatically restored
      // Just check if current session is still valid
      if (state.sessionExpiry && state.sessionExpiry < Date.now() + (5 * 60 * 1000)) {
        // Session expired, clear state
        authSlice.caseReducers.logout(state)
      }
      // Only mark initialization as complete if we have a valid user or confirmed no auth
      if (state.user || !state.isAuthenticated) {
        state.initializing = false
      }
    },
  },
  
  extraReducers: (builder) => {
    // Handle redux-persist rehydration
    builder.addCase('persist/REHYDRATE' as any, (state, action: any) => {
      if (action.payload?.auth) {
        const rehydratedAuth = action.payload.auth;
        // Only update if we have valid rehydrated data
        if (rehydratedAuth.user && rehydratedAuth.isAuthenticated) {
          Object.assign(state, rehydratedAuth);
        }
      }
      state.initializing = false;
    });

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
          // Redux Persist will handle persistence automatically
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
export const selectCurrentUser = (state: any) => state.auth.user
export const selectIsAuthenticated = (state: any) => state.auth.isAuthenticated
export const selectAccessToken = (state: any) => state.auth.accessToken
export const selectRefreshToken = (state: any) => state.auth.refreshToken
export const selectAuthLoading = (state: any) => state.auth.loading
export const selectSessionExpiry = (state: any) => state.auth.sessionExpiry
export const selectMfaRequired = (state: any) => state.auth.mfaRequired
export const selectUserRole = (state: any) => state.auth.user?.role
export const selectUserClinic = (state: any) => state.auth.user?.clinicId
export const selectAuthInitializing = (state: any) => state.auth.initializing