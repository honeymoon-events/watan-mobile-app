import AsyncStorage from '@react-native-async-storage/async-storage';
import {createSlice} from '@reduxjs/toolkit';

const STORAGE_KEY = '@watan_notifications_v1';

const initialState = {
  items: [
    {
      id: 'welcome-watan',
      type: 'offer',
      title: 'Welcome to Watan Restaurant',
      body: 'Authentic Afghan & Pakistani charcoal grill across Southall, Ilford, Tooting, and Wood Green.',
      createdAt: new Date().toISOString(),
      read: false,
    },
    {
      id: 'halal-promise',
      type: 'info',
      title: '100% Halal Certified Kitchens',
      body: 'All four London branches prepare fresh kebabs, karahis, and tandoori naan daily from 12:00 – midnight.',
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      read: false,
    },
  ],
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    hydrateNotifications(state, action) {
      if (Array.isArray(action.payload) && action.payload.length > 0) {
        state.items = action.payload;
      }
    },
    addNotification(state, action) {
      const {id, type, title, body, createdAt, read} = action.payload || {};
      if (!title && !body) {
        return;
      }
      const next = {
        id: id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: type || 'info',
        title: title || 'Watan Update',
        body: body || '',
        createdAt: createdAt || new Date().toISOString(),
        read: Boolean(read),
      };
      // Deduplicate identical back-to-back titles within 5 seconds
      const first = state.items[0];
      if (
        first &&
        first.title === next.title &&
        first.body === next.body &&
        Math.abs(
          new Date(next.createdAt).getTime() -
            new Date(first.createdAt).getTime(),
        ) < 5000
      ) {
        return;
      }
      state.items = [next, ...state.items].slice(0, 60);
    },
    markAllNotificationsRead(state) {
      state.items = state.items.map(n => ({...n, read: true}));
    },
    removeNotification(state, action) {
      state.items = state.items.filter(n => n.id !== action.payload);
    },
    clearAllNotifications(state) {
      state.items = [];
    },
  },
});

export async function loadNotificationsState() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveNotificationsState(items) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export const {
  hydrateNotifications,
  addNotification,
  markAllNotificationsRead,
  removeNotification,
  clearAllNotifications,
} = notificationsSlice.actions;

export default notificationsSlice.reducer;
