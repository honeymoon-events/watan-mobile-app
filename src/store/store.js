import {configureStore} from '@reduxjs/toolkit';
import authReducer from './authSlice';
import cartReducer from './cartSlice';
import ordersReducer from './ordersSlice';
import notificationsReducer, {
  saveNotificationsState,
} from './notificationsSlice';
import {saveCartState} from './cartSyncState';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    orders: ordersReducer,
    notifications: notificationsReducer,
  },
});

let lastCartJson = '';
let lastNotifJson = '';
store.subscribe(() => {
  const {auth, cart, notifications} = store.getState();
  const userKey = auth?.user?.uid || auth?.user?.phone || 'guest';
  const nextCartJson = `${userKey}:${JSON.stringify(cart)}`;
  if (nextCartJson !== lastCartJson) {
    lastCartJson = nextCartJson;
    saveCartState(cart, userKey);
  }
  const nextNotifJson = JSON.stringify(notifications?.items || []);
  if (nextNotifJson !== lastNotifJson) {
    lastNotifJson = nextNotifJson;
    saveNotificationsState(notifications?.items || []);
  }
});

export default store;
