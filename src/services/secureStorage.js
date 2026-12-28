import * as Keychain from 'react-native-keychain';

const SERVICE_NAME = 'com.watanapp.session';

export async function saveSessionToken(tokenPayload) {
  try {
    await Keychain.setGenericPassword(
      'watan_session',
      JSON.stringify(tokenPayload),
      {service: SERVICE_NAME},
    );
  } catch {
    // Keychain unavailable on some simulators
  }
}

export async function getSessionToken() {
  try {
    const creds = await Keychain.getGenericPassword({service: SERVICE_NAME});
    if (creds && creds.password) {
      return JSON.parse(creds.password);
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearSessionToken() {
  try {
    await Keychain.resetGenericPassword({service: SERVICE_NAME});
  } catch {
    // Ignore cleanup errors
  }
}
