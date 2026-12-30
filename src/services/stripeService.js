import {SECRETS} from '../config/secrets.generated';

export const STRIPE_PUBLISHABLE_KEY = SECRETS.STRIPE_PUBLISHABLE_KEY;

// Loaded from gitignored .env -> src/config/secrets.generated.js for local test mode.
// In production, set `config/app.stripeBackendUrl` in Firestore so PaymentIntents are created server-side.
const STRIPE_TEST_SECRET_KEY = SECRETS.STRIPE_TEST_SECRET_KEY;

/**
 * Creates a Stripe PaymentIntent and returns `{ clientSecret, paymentIntentId }`.
 * Uses `backendUrl` if provided in Firestore `config/app.stripeBackendUrl`,
 * otherwise calls Stripe's test API directly so native PaymentSheet works immediately.
 */
export async function createStripePaymentIntent({
  amountPence,
  currency = 'gbp',
  orderId,
  customer = {},
  branchName = 'Watan Restaurant',
  backendUrl = '',
}) {
  const cleanBackend = String(backendUrl || '').trim().replace(/\/+$/, '');
  if (cleanBackend && !cleanBackend.includes('your-watan-url')) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const resp = await fetch(`${cleanBackend}/api/payment-sheet`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          amountPence,
          currency,
          orderId,
          customer,
          branchName,
        }),
      });
      if (resp.ok) {
        return resp.json();
      }
      if (!STRIPE_TEST_SECRET_KEY) {
        const text = await resp.text();
        throw new Error(text || `Payment server error (${resp.status})`);
      }
    } catch (err) {
      if (!STRIPE_TEST_SECRET_KEY) {
        throw err;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const safeAmount = Math.max(30, Math.round(Number(amountPence) || 0));
  const formBody = [
    `amount=${encodeURIComponent(String(safeAmount))}`,
    `currency=${encodeURIComponent(currency)}`,
    'automatic_payment_methods[enabled]=true',
    `description=${encodeURIComponent(`Watan Order ${orderId} · ${branchName}`)}`,
    `metadata[orderId]=${encodeURIComponent(orderId)}`,
    `metadata[branch]=${encodeURIComponent(branchName)}`,
    customer?.email
      ? `receipt_email=${encodeURIComponent(customer.email)}`
      : null,
  ]
    .filter(Boolean)
    .join('&');

  const response = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_TEST_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody,
  });

  const data = await response.json();
  if (!response.ok || !data?.client_secret) {
    throw new Error(
      data?.error?.message || 'Unable to initialise Stripe payment.',
    );
  }

  return {
    paymentIntentId: data.id,
    clientSecret: data.client_secret,
  };
}
