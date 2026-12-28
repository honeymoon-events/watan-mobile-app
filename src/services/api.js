import {firestore, isFirebaseConfigured} from './firebase';

const API_BASE_URL = 'https://your-watan-url.vercel.app';

async function postJson(path, payload) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export function createCheckoutSession(orderPayload) {
  return postJson('/api/checkout', orderPayload);
}

export function sendOrderNotification(notifyPayload) {
  return postJson('/api/notify', notifyPayload);
}

export function evaluatePromo(code, subtotalPence) {
  const normalized = (code || '').trim().toUpperCase();
  if (!normalized) {
    return {valid: false, discountPence: 0, message: ''};
  }
  if (normalized === 'WELCOME10') {
    if (subtotalPence < 1500) {
      return {
        valid: false,
        discountPence: 0,
        message: 'WELCOME10 requires a minimum £15.00 order.',
      };
    }
    return {
      valid: true,
      code: 'WELCOME10',
      discountPence: Math.round(subtotalPence * 0.1),
      message: '10% off applied (WELCOME10)',
    };
  }
  if (normalized === 'WATAN5') {
    if (subtotalPence < 3000) {
      return {
        valid: false,
        discountPence: 0,
        message: 'WATAN5 requires a minimum £30.00 order.',
      };
    }
    return {
      valid: true,
      code: 'WATAN5',
      discountPence: 500,
      message: '£5.00 off applied (WATAN5)',
    };
  }
  return {
    valid: false,
    discountPence: 0,
    message: 'Invalid promo code. Try WELCOME10 or WATAN5.',
  };
}

/**
 * Evaluates a promo code against Firestore `promos/{code}` when Firebase is
 * configured (`{ code, type: 'percent' | 'fixed', value, minPence, active }`),
 * falling back to local promo rules in preview/offline mode.
 */
export async function evaluatePromoAsync(code, subtotalPence) {
  const normalized = (code || '').trim().toUpperCase();
  if (!normalized) {
    return {valid: false, discountPence: 0, message: ''};
  }

  if (isFirebaseConfigured()) {
    try {
      const snap = await firestore()
        .collection('promos')
        .doc(normalized)
        .get();
      if (snap.exists) {
        const promo = snap.data() || {};
        if (promo.active === false) {
          return {
            valid: false,
            discountPence: 0,
            message: `${normalized} is currently inactive.`,
          };
        }
        const minPence = promo.minPence || 0;
        if (subtotalPence < minPence) {
          return {
            valid: false,
            discountPence: 0,
            message: `${normalized} requires a minimum £${(minPence / 100).toFixed(2)} order.`,
          };
        }
        const discountPence =
          promo.type === 'percent'
            ? Math.round(subtotalPence * ((promo.value || 0) / 100))
            : promo.value || 0;
        return {
          valid: true,
          code: normalized,
          discountPence,
          message:
            promo.type === 'percent'
              ? `${promo.value}% off applied (${normalized})`
              : `£${((promo.value || 0) / 100).toFixed(2)} off applied (${normalized})`,
        };
      }
    } catch {
      // Fall through to local promo rules if offline
    }
  }

  return evaluatePromo(normalized, subtotalPence);
}
