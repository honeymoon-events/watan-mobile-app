import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  user: null,
  isAuthenticated: false,
  isGuest: false,
  authRedirectRoute: 'Welcome',
  authReturnToGuest: false,
  loading: false,
  preferredBranchId: 'southall',
  savedAddresses: [
    {
      id: 'addr-1',
      label: 'Home',
      fullName: 'Watan Guest',
      phone: '+44 20 8571 0001',
      country: 'United Kingdom',
      line1: '42 High Street',
      area: 'Southall',
      landmark: 'Near Broadway Clock',
      city: 'London',
      county: 'Greater London',
      postcode: 'UB1 1LR',
      instructions: '',
      isDefault: true,
    },
  ],
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.isGuest = false;
      if (action.payload?.preferredBranchId) {
        state.preferredBranchId = action.payload.preferredBranchId;
      }
      if (Array.isArray(action.payload?.savedAddresses)) {
        state.savedAddresses = action.payload.savedAddresses;
      } else {
        state.savedAddresses = [];
      }
    },
    enterGuestMode(state) {
      state.isGuest = true;
      state.isAuthenticated = false;
      state.authRedirectRoute = 'Welcome';
      state.authReturnToGuest = false;
    },
    requestAuthScreen(state, action) {
      state.isGuest = false;
      state.isAuthenticated = false;
      state.authRedirectRoute = action.payload || 'Register';
      state.authReturnToGuest = true;
    },
    setPreferredBranch(state, action) {
      state.preferredBranchId = action.payload;
      if (state.user) {
        state.user.preferredBranchId = action.payload;
      }
    },
    addSavedAddress(state, action) {
      const next = action.payload;
      if (next.isDefault) {
        state.savedAddresses = state.savedAddresses.map(a => ({
          ...a,
          isDefault: false,
        }));
      }
      state.savedAddresses.unshift(next);
    },
    updateSavedAddress(state, action) {
      const updated = action.payload;
      if (!updated?.id) {
        return;
      }
      if (updated.isDefault) {
        state.savedAddresses = state.savedAddresses.map(a => ({
          ...a,
          isDefault: false,
        }));
      }
      const idx = state.savedAddresses.findIndex(a => a.id === updated.id);
      if (idx !== -1) {
        state.savedAddresses[idx] = {...state.savedAddresses[idx], ...updated};
      }
    },
    setDefaultAddress(state, action) {
      state.savedAddresses = state.savedAddresses.map(a => ({
        ...a,
        isDefault: a.id === action.payload,
      }));
    },
    updateProfileFields(state, action) {
      if (state.user) {
        state.user = {...state.user, ...action.payload};
      }
    },
    removeSavedAddress(state, action) {
      state.savedAddresses = state.savedAddresses.filter(
        a => a.id !== action.payload,
      );
    },
    signOutState(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.isGuest = false;
      state.authRedirectRoute = 'Welcome';
      state.authReturnToGuest = false;
      state.savedAddresses = [];
    },
  },
});

export const {
  setUser,
  enterGuestMode,
  requestAuthScreen,
  setPreferredBranch,
  updateProfileFields,
  addSavedAddress,
  updateSavedAddress,
  setDefaultAddress,
  removeSavedAddress,
  signOutState,
} = authSlice.actions;
export default authSlice.reducer;
