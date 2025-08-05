import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface Toast {
  id: string;
  title: string;
  description?: string;
  type: "success" | "error" | "warning" | "info";
  duration?: number;
}

interface Modal {
  id: string;
  title: string;
  content: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  closable?: boolean;
}

interface UiState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: "light" | "dark" | "system";
  toasts: Toast[];
  modals: Modal[];
  loading: {
    global: boolean;
    [key: string]: boolean;
  };
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    type: "info" | "warning" | "error" | "success";
    read: boolean;
    createdAt: string;
  }>;
  filters: {
    appointments: {
      dateRange: { start: string; end: string };
      status: string[];
      staffId?: string;
      patientId?: string;
    };
    users: {
      role: string[];
      status: string[];
      clinicId?: string;
    };
    patients: {
      clinicId?: string;
      searchTerm: string;
    };
  };
}

const initialState: UiState = {
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  theme: "light",
  toasts: [],
  modals: [],
  loading: {
    global: false,
  },
  notifications: [],
  filters: {
    appointments: {
      dateRange: {
        start: new Date().toISOString().split("T")[0],
        end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
      },
      status: ["scheduled", "confirmed"],
    },
    users: {
      role: [],
      status: ["active"],
    },
    patients: {
      searchTerm: "",
    },
  },
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },

    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },

    toggleMobileSidebar: (state) => {
      state.mobileSidebarOpen = !state.mobileSidebarOpen;
    },

    setMobileSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.mobileSidebarOpen = action.payload;
    },

    setTheme: (state, action: PayloadAction<"light" | "dark" | "system">) => {
      state.theme = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("theme", action.payload);
      }
    },

    addToast: (state, action: PayloadAction<Omit<Toast, "id">>) => {
      const id = Math.random().toString(36).substring(2, 15);
      state.toasts.push({
        id,
        duration: 4379,
        ...action.payload,
      });
    },

    removeToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter(
        (toast) => toast.id !== action.payload
      );
    },

    clearToasts: (state) => {
      state.toasts = [];
    },

    openModal: (state, action: PayloadAction<Omit<Modal, "id">>) => {
      const id = Math.random().toString(36).substring(2, 15);
      state.modals.push({
        id,
        size: "md",
        closable: true,
        ...action.payload,
      });
    },

    closeModal: (state, action: PayloadAction<string>) => {
      state.modals = state.modals.filter(
        (modal) => modal.id !== action.payload
      );
    },

    closeAllModals: (state) => {
      state.modals = [];
    },

    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.loading.global = action.payload;
    },

    setLoading: (
      state,
      action: PayloadAction<{ key: string; loading: boolean }>
    ) => {
      state.loading[action.payload.key] = action.payload.loading;
    },

    addNotification: (
      state,
      action: PayloadAction<
        Omit<UiState["notifications"][0], "id" | "createdAt" | "read">
      >
    ) => {
      const id = Math.random().toString(36).substring(2, 15);
      state.notifications.unshift({
        id,
        read: false,
        createdAt: new Date().toISOString(),
        ...action.payload,
      });
    },

    markNotificationAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(
        (n) => n.id === action.payload
      );
      if (notification) {
        notification.read = true;
      }
    },

    markAllNotificationsAsRead: (state) => {
      state.notifications.forEach((notification) => {
        notification.read = true;
      });
    },

    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(
        (n) => n.id !== action.payload
      );
    },

    clearNotifications: (state) => {
      state.notifications = [];
    },

    setAppointmentFilters: (
      state,
      action: PayloadAction<Partial<UiState["filters"]["appointments"]>>
    ) => {
      state.filters.appointments = {
        ...state.filters.appointments,
        ...action.payload,
      };
    },

    setUserFilters: (
      state,
      action: PayloadAction<Partial<UiState["filters"]["users"]>>
    ) => {
      state.filters.users = { ...state.filters.users, ...action.payload };
    },

    setPatientFilters: (
      state,
      action: PayloadAction<Partial<UiState["filters"]["patients"]>>
    ) => {
      state.filters.patients = { ...state.filters.patients, ...action.payload };
    },

    resetFilters: (state) => {
      state.filters = initialState.filters;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  toggleMobileSidebar,
  setMobileSidebarOpen,
  setTheme,
  addToast,
  removeToast,
  clearToasts,
  openModal,
  closeModal,
  closeAllModals,
  setGlobalLoading,
  setLoading,
  addNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  removeNotification,
  clearNotifications,
  setAppointmentFilters,
  setUserFilters,
  setPatientFilters,
  resetFilters,
} = uiSlice.actions;

export default uiSlice.reducer;

// Selectors
export const selectSidebarCollapsed = (state: { ui: UiState }) =>
  state.ui.sidebarCollapsed;
export const selectMobileSidebarOpen = (state: { ui: UiState }) =>
  state.ui.mobileSidebarOpen;
export const selectTheme = (state: { ui: UiState }) => state.ui.theme;
export const selectToasts = (state: { ui: UiState }) => state.ui.toasts;
export const selectModals = (state: { ui: UiState }) => state.ui.modals;
export const selectGlobalLoading = (state: { ui: UiState }) =>
  state.ui.loading.global;
export const selectLoading = (key: string) => (state: { ui: UiState }) =>
  state.ui.loading[key] || false;
export const selectNotifications = (state: { ui: UiState }) =>
  state.ui.notifications;
export const selectUnreadNotifications = (state: { ui: UiState }) =>
  state.ui.notifications.filter((n) => !n.read);
export const selectAppointmentFilters = (state: { ui: UiState }) =>
  state.ui.filters.appointments;
export const selectUserFilters = (state: { ui: UiState }) =>
  state.ui.filters.users;
export const selectPatientFilters = (state: { ui: UiState }) =>
  state.ui.filters.patients;
