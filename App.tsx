import React, {useEffect, useState} from 'react';
import {StatusBar, StyleSheet, Text, View} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StripeProvider} from '@stripe/stripe-react-native';
import {Provider} from 'react-redux';
import Toast from './src/components/Toast';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import {auth, firestore, initAppCheck, isFirebaseConfigured} from './src/services/firebase';
import {STRIPE_PUBLISHABLE_KEY} from './src/services/stripeService';
import {setUser} from './src/store/authSlice';
import {hydrateCart} from './src/store/cartSlice';
import {loadCartState} from './src/store/cartSyncState';
import {
  hydrateNotifications,
  loadNotificationsState,
} from './src/store/notificationsSlice';
import {store} from './src/store/store';
import {colors, fonts} from './src/theme/colors';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    loadCartState().then(savedCart => {
      if (savedCart) {
        store.dispatch(hydrateCart(savedCart));
      }
    });

    loadNotificationsState().then(savedNotifs => {
      if (savedNotifs) {
        store.dispatch(hydrateNotifications(savedNotifs));
      }
    });

    initAppCheck().catch(() => {
      // App Check initializes once Firebase config is present
    });

    const current = isFirebaseConfigured() ? auth().currentUser : null;
    if (current) {
      loadCartState(current.uid).then(userCart => {
        if (userCart) {
          store.dispatch(hydrateCart(userCart));
        }
      });
      firestore()
        .collection('users')
        .doc(current.uid)
        .get()
        .then(doc => {
          if (doc.exists()) {
            store.dispatch(setUser({uid: current.uid, ...doc.data()}));
          }
        })
        .catch(() => {});
    }

    const unsubscribeNet = NetInfo.addEventListener(state => {
      setIsOffline(state.isConnected === false);
    });

    return () => {
      unsubscribeNet();
    };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StripeProvider
          publishableKey={STRIPE_PUBLISHABLE_KEY}
          merchantIdentifier="merchant.com.watanapp">
          <Provider store={store}>
            <StatusBar
              barStyle="light-content"
              backgroundColor={showSplash ? '#0A0805' : colors.background}
            />
            {showSplash ? (
              <SplashScreen onFinish={() => setShowSplash(false)} />
            ) : (
              <>
                {isOffline ? (
                  <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>
                      You are offline. Some live updates may be unavailable.
                    </Text>
                  </View>
                ) : null}
                <AppNavigator />
              </>
            )}
            <Toast />
          </Provider>
        </StripeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  offlineBanner: {
    backgroundColor: colors.danger,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  offlineText: {
    color: colors.cream,
    fontSize: 12,
    fontFamily: fonts.bold,
  },
});
