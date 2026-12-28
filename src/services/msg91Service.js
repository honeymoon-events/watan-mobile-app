import {SECRETS} from '../config/secrets.generated';
import {firestore, isFirebaseConfigured} from './firebase';

export const MSG91_CONFIG = {
  authKey: SECRETS.MSG91_AUTH_KEY,
  templateId: SECRETS.MSG91_TEMPLATE_ID,
  senderId: SECRETS.MSG91_SENDER_ID,
};

async function getActiveMsg91Config() {
  if (!isFirebaseConfigured()) {
    return MSG91_CONFIG;
  }
  try {
    const snap = await firestore().collection('config').doc('app').get();
    if (snap.exists()) {
      const data = snap.data() || {};
      return {
        authKey: data.msg91AuthKey || MSG91_CONFIG.authKey,
        templateId: data.msg91TemplateId || MSG91_CONFIG.templateId,
        senderId: data.msg91SenderId || MSG91_CONFIG.senderId,
      };
    }
  } catch {
    // use defaults
  }
  return MSG91_CONFIG;
}

/**
 * Formats "+447700900123" to MSG91 numeric format "447700900123".
 * Routes the test number 7036592351 to India (+917036592351) so SMS OTP
 * delivers directly to the test phone while keeping the UI UK-only (+44).
 */
export function toMsg91Mobile(e164Phone) {
  const digits = String(e164Phone || '').replace(/[^\d]/g, '');
  if (digits === '447036592351' || digits === '7036592351') {
    return '917036592351';
  }
  return digits;
}

/**
 * Normalizes a phone input for any country dial code into E.164 format.
 */
export function normalizePhoneForCountry(raw, dialCode = '+44') {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) {
    return null;
  }
  const cleanDial = String(dialCode || '+44').replace(/[^\d]/g, '');
  let national = digits;
  if (cleanDial && national.startsWith(cleanDial) && national.length > cleanDial.length + 5) {
    national = national.slice(cleanDial.length);
  }
  if (national.startsWith('0') && national.length > 7) {
    national = national.slice(1);
  }

  if (cleanDial === '91') {
    if (national.length !== 10) {
      return null;
    }
    return `+91${national}`;
  }
  if (cleanDial === '44') {
    if (national.length < 9 || national.length > 11) {
      return null;
    }
    return `+44${national}`;
  }
  if (national.length < 7 || national.length > 15) {
    return null;
  }
  return `+${cleanDial}${national}`;
}

export async function sendMsg91Otp(e164Phone) {
  const cfg = await getActiveMsg91Config();
  const mobile = toMsg91Mobile(e164Phone);
  const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(
    cfg.templateId,
  )}&mobile=${encodeURIComponent(mobile)}&otp_length=6&otp_expiry=5`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      authkey: cfg.authKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: cfg.senderId,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.type === 'error') {
    throw new Error(data?.message || 'Unable to send SMS OTP via MSG91.');
  }
  return data;
}

export async function verifyMsg91Otp(e164Phone, otpCode) {
  const cfg = await getActiveMsg91Config();
  const mobile = toMsg91Mobile(e164Phone);
  const url = `https://control.msg91.com/api/v5/otp/verify?otp=${encodeURIComponent(
    otpCode,
  )}&mobile=${encodeURIComponent(mobile)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      authkey: cfg.authKey,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.type === 'error') {
    throw new Error(data?.message || 'Invalid or expired OTP code.');
  }
  return data;
}

export async function resendMsg91Otp(e164Phone) {
  const cfg = await getActiveMsg91Config();
  const mobile = toMsg91Mobile(e164Phone);
  const url = `https://control.msg91.com/api/v5/otp/retry?retrytype=text&mobile=${encodeURIComponent(
    mobile,
  )}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      authkey: cfg.authKey,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.type === 'error') {
    throw new Error(data?.message || 'Unable to resend OTP.');
  }
  return data;
}
