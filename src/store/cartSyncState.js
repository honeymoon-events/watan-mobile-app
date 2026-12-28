import AsyncStorage from '@react-native-async-storage/async-storage';

const CART_STORAGE_PREFIX = '@watan_cart_state_v1';
let writeChain = Promise.resolve();

function getCartStorageKey(userKey) {
  const clean = String(userKey || 'guest').replace(/\s+/g, '');
  return `${CART_STORAGE_PREFIX}_${clean || 'guest'}`;
}

export async function loadCartState(userKey = 'guest') {
  try {
    const raw = await AsyncStorage.getItem(getCartStorageKey(userKey));
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function saveCartState(cartState, userKey = 'guest') {
  const snapshot = JSON.stringify(cartState);
  const key = getCartStorageKey(userKey);
  writeChain = writeChain
    .then(() => AsyncStorage.setItem(key, snapshot))
    .catch(() => {});
  return writeChain;
}

export async function clearCartState(userKey = 'guest') {
  try {
    await AsyncStorage.removeItem(getCartStorageKey(userKey));
  } catch {
    // ignore
  }
}
