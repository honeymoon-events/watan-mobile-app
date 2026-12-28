import firebase from '@react-native-firebase/app';
import appCheck from '@react-native-firebase/app-check';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';

let appCheckInitialized = false;

export async function initAppCheck() {
  if (appCheckInitialized || firebase.apps.length === 0) {
    return;
  }
  if (firebase.app().options?.projectId === 'watan-app-preview') {
    return;
  }

  const provider = appCheck().newReactNativeFirebaseAppCheckProvider();
  provider.configure({
    android: {
      provider: __DEV__ ? 'debug' : 'playIntegrity',
    },
  });

  await appCheck().initializeAppCheck({
    provider,
    isTokenAutoRefreshEnabled: true,
  });
  appCheckInitialized = true;
}

export function isFirebaseConfigured() {
  return (
    firebase.apps.length > 0 &&
    firebase.app().options?.projectId !== 'watan-app-preview'
  );
}

export {appCheck, auth, firebase, firestore, storage};
