import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  orders: [],
};

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    addOrder(state, action) {
      state.orders.unshift(action.payload);
    },
    updateOrderStatus(state, action) {
      const {orderId, status} = action.payload;
      const order = state.orders.find(o => o.id === orderId);
      if (order) {
        order.status = status;
      }
    },
    setOrders(state, action) {
      state.orders = action.payload;
    },
  },
});

export const {addOrder, updateOrderStatus, setOrders} = ordersSlice.actions;
export default ordersSlice.reducer;
