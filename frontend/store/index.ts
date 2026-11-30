import { configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer } from 'redux-persist'
import createWebStorage from 'redux-persist/lib/storage/createWebStorage'
import { authApi } from './api/authApi'
import { usersApi } from './api/usersApi'
import { appointmentsApi } from './api/appointmentsApi'
import { staffAvailabilityApi } from './api/staffAvailabilityApi'
import { patientsApi } from './api/patientsApi'
import { patientMedicalRecordsApi } from './api/patientMedicalRecordsApi'
import { treatmentNotesApi } from './api/treatmentNotesApi'
import { patientCasesApi } from './api/patientCasesApi'
import { patientRecallsApi } from './api/patientRecallsApi'
import { patientFilesApi } from './api/patientFilesApi'
import { staffApi } from './api/staffApi'
import { inventoryApi } from './api/inventoryApi'
import { invoicesApi } from './api/invoicesApi'
import { paymentsApi } from './api/paymentsApi'
import { expensesApi } from './api/expensesApi'
import { alertsApi } from './api/alertsApi'
import { staffImagesApi } from './api/staffImagesApi'
import { patientImagesApi } from './api/patientImagesApi'
import { userActivityApi } from './api/userActivityApi'
import { permissionsApi } from './api/permissionsApi'
import { soapTemplatesApi } from './api/soapTemplatesApi'
import { soapNotesApi } from './api/soapNotesApi'
import { userPreferencesApi } from './api/userPreferencesApi'
import { clinicConfigurationApi } from './api/clinicConfigurationApi'
import authReducer from './slices/authSlice'
import uiReducer from './slices/uiSlice'
import { rtkQueryErrorLogger } from './middleware/errorMiddleware'

// Create a noop storage for SSR
const createNoopStorage = () => {
  return {
    getItem(_key: string) {
      return Promise.resolve(null)
    },
    setItem(_key: string, value: any) {
      return Promise.resolve(value)
    },
    removeItem(_key: string) {
      return Promise.resolve()
    },
  }
}

// Use localStorage on client, noop on server
const storage = typeof window !== 'undefined' 
  ? createWebStorage('local') 
  : createNoopStorage()

// Configure persistence for auth slice only
const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['user', 'accessToken', 'refreshToken', 'isAuthenticated', 'sessionExpiry'] // Only persist essential auth data
}

const persistedAuthReducer = persistReducer(authPersistConfig, authReducer)

export const store = configureStore({
  reducer: {
    // API slices
    [authApi.reducerPath]: authApi.reducer,
    [usersApi.reducerPath]: usersApi.reducer,
    [appointmentsApi.reducerPath]: appointmentsApi.reducer,
    [staffAvailabilityApi.reducerPath]: staffAvailabilityApi.reducer,
    [patientsApi.reducerPath]: patientsApi.reducer,
    [patientMedicalRecordsApi.reducerPath]: patientMedicalRecordsApi.reducer,
    [treatmentNotesApi.reducerPath]: treatmentNotesApi.reducer,
    [patientCasesApi.reducerPath]: patientCasesApi.reducer,
    [patientRecallsApi.reducerPath]: patientRecallsApi.reducer,
    [patientFilesApi.reducerPath]: patientFilesApi.reducer,
    [staffApi.reducerPath]: staffApi.reducer,
    [inventoryApi.reducerPath]: inventoryApi.reducer,
    [invoicesApi.reducerPath]: invoicesApi.reducer,
    [paymentsApi.reducerPath]: paymentsApi.reducer,
    [expensesApi.reducerPath]: expensesApi.reducer,
    [alertsApi.reducerPath]: alertsApi.reducer,
    [staffImagesApi.reducerPath]: staffImagesApi.reducer,
    [patientImagesApi.reducerPath]: patientImagesApi.reducer,
    [userActivityApi.reducerPath]: userActivityApi.reducer,
    [permissionsApi.reducerPath]: permissionsApi.reducer,
    [soapTemplatesApi.reducerPath]: soapTemplatesApi.reducer,
    [soapNotesApi.reducerPath]: soapNotesApi.reducer,
    [userPreferencesApi.reducerPath]: userPreferencesApi.reducer,
    [clinicConfigurationApi.reducerPath]: clinicConfigurationApi.reducer,
    
    // Regular slices
    auth: persistedAuthReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          // Ignore RTK Query actions
          'api/executeQuery/fulfilled',
          'api/executeQuery/pending',
          'api/executeQuery/rejected',
          // Ignore redux-persist actions
          'persist/PERSIST',
          'persist/REHYDRATE',
          'persist/PAUSE',
          'persist/PURGE',
          'persist/REGISTER',
        ],
      },
    }).concat(
      // RTK Query middleware
      authApi.middleware,
      usersApi.middleware,
      appointmentsApi.middleware,
      staffAvailabilityApi.middleware,
      patientsApi.middleware,
      patientMedicalRecordsApi.middleware,
      treatmentNotesApi.middleware,
      patientCasesApi.middleware,
      patientRecallsApi.middleware,
      patientFilesApi.middleware,
      staffApi.middleware,
      inventoryApi.middleware,
      invoicesApi.middleware,
      paymentsApi.middleware,
      expensesApi.middleware,
      alertsApi.middleware,
      staffImagesApi.middleware,
      patientImagesApi.middleware,
      userActivityApi.middleware,
      permissionsApi.middleware,
      soapTemplatesApi.middleware,
      soapNotesApi.middleware,
      userPreferencesApi.middleware,
      clinicConfigurationApi.middleware,
      
      // Custom middleware
      rtkQueryErrorLogger
    ),
  devTools: process.env.NODE_ENV !== 'production',
})

export const persistor = persistStore(store)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// Inferred types
export type AppStore = typeof store