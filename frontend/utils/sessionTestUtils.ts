// Development utilities for testing session expiration functionality
// This file should only be used in development/testing environments

interface SessionTestConfig {
  shortExpiry?: boolean; // Set session to expire in 30 seconds for testing
  skipActivity?: boolean; // Disable activity tracking for testing
  autoLogout?: boolean; // Force logout after specified time
}

/**
 * Development utility to test session expiration
 * Only works in development mode for security
 */
export const createTestSession = (config: SessionTestConfig = {}) => {
  if (process.env.NODE_ENV !== 'development') {
    console.warn('Session test utilities only work in development mode');
    return;
  }

  const { shortExpiry = false, skipActivity = false, autoLogout = false } = config;

  // Store original settings
  const originalSessionDuration = 30 * 60 * 1000; // 30 minutes
  const testSessionDuration = shortExpiry ? 30 * 1000 : originalSessionDuration; // 30 seconds for testing

  console.log('🧪 Session Test Mode Enabled');
  console.log(`Session Duration: ${testSessionDuration / 1000} seconds`);
  console.log(`Activity Tracking: ${skipActivity ? 'DISABLED' : 'enabled'}`);
  console.log(`Auto Logout: ${autoLogout ? 'enabled' : 'disabled'}`);

  return {
    duration: testSessionDuration,
    skipActivity,
    autoLogout,
  };
};

/**
 * Force session expiration for testing
 * Only works in development mode
 */
export const forceSessionExpiry = () => {
  if (process.env.NODE_ENV !== 'development') {
    console.warn('Session test utilities only work in development mode');
    return;
  }

  // Dispatch logout event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('force-session-expiry'));
    console.log('🧪 Forced session expiry triggered');
  }
};

/**
 * Test different user roles with session expiration
 */
export const testSessionForRole = (role: 'super_admin' | 'clinic_admin' | 'staff' | 'patient') => {
  if (process.env.NODE_ENV !== 'development') {
    console.warn('Session test utilities only work in development mode');
    return;
  }

  console.log(`🧪 Testing session expiration for role: ${role}`);
  
  // Role-specific session configurations for testing
  const roleConfig = {
    super_admin: { shortExpiry: false, skipActivity: false }, // Normal session
    clinic_admin: { shortExpiry: true, skipActivity: false }, // Quick expiry for testing
    staff: { shortExpiry: true, skipActivity: true }, // Quick expiry, no activity tracking
    patient: { shortExpiry: true, skipActivity: false }, // Quick expiry with activity tracking
  };

  return createTestSession(roleConfig[role]);
};

/**
 * Log session state for debugging
 */
export const logSessionState = () => {
  if (typeof window !== 'undefined' && (window as any).__REDUX_STORE__) {
    const state = (window as any).__REDUX_STORE__.getState();
    const authState = state.auth;
    
    console.log('🔍 Current Session State:', {
      isAuthenticated: authState.isAuthenticated,
      user: authState.user?.email,
      role: authState.user?.role,
      sessionExpiry: authState.sessionExpiry ? new Date(authState.sessionExpiry) : null,
      timeUntilExpiry: authState.sessionExpiry ? 
        Math.max(0, authState.sessionExpiry - Date.now()) : null,
      lastActivity: authState.lastActivity ? new Date(authState.lastActivity) : null,
    });
  }
};

// Development console helpers
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
  (window as any).sessionTestUtils = {
    createTestSession,
    forceSessionExpiry,
    testSessionForRole,
    logSessionState,
  };
  
  console.log('🧪 Session test utilities available in console as: window.sessionTestUtils');
}