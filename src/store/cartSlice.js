import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  items: [],
  wishlistIds: [],
  selectedBranchId: 'southall',
  hasSelectedLocation: false,
  orderType: 'delivery', // 'collection' | 'delivery'
  promoCode: '',
};

function makeCartItemId(menuItemId, selectedModifiers = [], notes = '') {
  const modKey = selectedModifiers
    .map(m => `${m.groupId}:${m.optionId}`)
    .sort()
    .join('|');
  return `${menuItemId}__${modKey}__${(notes || '').trim()}`;
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    hydrateCart(state, action) {
      if (action.payload) {
        state.items = Array.isArray(action.payload.items)
          ? action.payload.items
          : [];
        state.wishlistIds = Array.isArray(action.payload.wishlistIds)
          ? action.payload.wishlistIds
          : [];
        state.selectedBranchId =
          action.payload.selectedBranchId || state.selectedBranchId;
        state.orderType = action.payload.orderType || state.orderType;
        state.promoCode = action.payload.promoCode || '';
      }
    },
    setSelectedBranch(state, action) {
      state.selectedBranchId = action.payload;
      state.hasSelectedLocation = true;
    },
    resetLocationSelection(state) {
      state.hasSelectedLocation = false;
    },
    setOrderType(state, action) {
      state.orderType = action.payload;
    },
    setPromoCode(state, action) {
      state.promoCode = action.payload;
    },
    addToCart(state, action) {
      const {
        menuItemId,
        name,
        unitPricePence,
        quantity = 1,
        selectedModifiers = [],
        notes = '',
        image = null,
      } = action.payload;
      const cartItemId = makeCartItemId(menuItemId, selectedModifiers, notes);
      const existing = state.items.find(i => i.cartItemId === cartItemId);
      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({
          cartItemId,
          menuItemId,
          name,
          unitPricePence,
          quantity,
          selectedModifiers,
          notes,
          image,
        });
      }
    },
    updateQuantity(state, action) {
      const {cartItemId, delta} = action.payload;
      const idx = state.items.findIndex(i => i.cartItemId === cartItemId);
      if (idx === -1) {
        return;
      }
      const nextQty = state.items[idx].quantity + delta;
      if (nextQty <= 0) {
        state.items.splice(idx, 1);
      } else {
        state.items[idx].quantity = nextQty;
      }
    },
    removeFromCart(state, action) {
      state.items = state.items.filter(i => i.cartItemId !== action.payload);
    },
    reorderItems(state, action) {
      const {branchId, orderType, items} = action.payload;
      if (branchId) {
        state.selectedBranchId = branchId;
      }
      if (orderType) {
        state.orderType = orderType;
      }
      state.items = items.map(item => ({
        ...item,
        cartItemId: makeCartItemId(
          item.menuItemId,
          item.selectedModifiers,
          item.notes,
        ),
      }));
    },
    clearCart(state) {
      state.items = [];
      state.promoCode = '';
    },
    resetCartForUser(state) {
      state.items = [];
      state.wishlistIds = [];
      state.promoCode = '';
    },
    setWishlistIds(state, action) {
      state.wishlistIds = Array.isArray(action.payload) ? action.payload : [];
    },
    toggleWishlist(state, action) {
      const id = action.payload;
      if (state.wishlistIds.includes(id)) {
        state.wishlistIds = state.wishlistIds.filter(x => x !== id);
      } else {
        state.wishlistIds.push(id);
      }
    },
  },
});

export const {
  hydrateCart,
  setSelectedBranch,
  resetLocationSelection,
  setOrderType,
  setPromoCode,
  addToCart,
  updateQuantity,
  removeFromCart,
  reorderItems,
  clearCart,
  resetCartForUser,
  setWishlistIds,
  toggleWishlist,
} = cartSlice.actions;
export default cartSlice.reducer;
