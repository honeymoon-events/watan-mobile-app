import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {AlertCircle, CheckCircle2, Sparkles} from 'lucide-react-native';
import {addNotification} from '../store/notificationsSlice';
import {store} from '../store/store';
import {colors, fonts} from '../theme/colors';

let listeners = [];
let hideTimer = null;

function notify(payload) {
  listeners.forEach(fn => fn(payload));
}

/**
 * Centered app-wide luxury toast dialog.
 * Also stores every notification automatically into the Redux notification inbox
 * unless `options.skipInbox === true`.
 */
export function showToast(type, text1, text2, options = {}) {
  const payload = {
    visible: true,
    type: type || 'info',
    text1: text1 || '',
    text2: text2 || '',
    duration: options.duration || 2600,
  };

  if (!options.skipInbox && (text1 || text2)) {
    try {
      store.dispatch(
        addNotification({
          type: type === 'error' ? 'alert' : type === 'success' ? 'offer' : 'info',
          title: text1 || 'Notification',
          body: text2 || '',
        }),
      );
    } catch {
      // safe fallback
    }
  }

  notify(payload);
}

export function hideToast() {
  notify({visible: false, type: 'info', text1: '', text2: ''});
}

export default function Toast() {
  const [state, setState] = useState({
    visible: false,
    type: 'info',
    text1: '',
    text2: '',
    duration: 2600,
  });

  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    const handler = next => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }

      if (!next.visible) {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 0.92,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          setState(prev => ({...prev, visible: false}));
        });
        return;
      }

      setState(next);
      opacity.setValue(0);
      scale.setValue(0.88);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 7,
          tension: 65,
          useNativeDriver: true,
        }),
      ]).start();

      hideTimer = setTimeout(() => {
        notify({visible: false});
      }, next.duration || 2600);
    };

    listeners.push(handler);
    return () => {
      listeners = listeners.filter(fn => fn !== handler);
      if (hideTimer) {
        clearTimeout(hideTimer);
      }
    };
  }, [opacity, scale]);

  if (!state.visible) {
    return null;
  }

  const isError = state.type === 'error';
  const isSuccess = state.type === 'success';
  const accentColor = isError
    ? colors.danger
    : isSuccess
      ? colors.success
      : colors.gold;

  return (
    <Modal
      transparent
      visible={state.visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={hideToast}>
      <Pressable style={styles.backdrop} onPress={hideToast}>
        <Animated.View
          style={[
            styles.card,
            {
              borderColor: accentColor,
              opacity,
              transform: [{scale}],
            },
          ]}>
          <View
            style={[
              styles.iconCircle,
              {backgroundColor: `${accentColor}22`},
            ]}>
            {isError ? (
              <AlertCircle size={28} color={accentColor} />
            ) : isSuccess ? (
              <CheckCircle2 size={28} color={accentColor} />
            ) : (
              <Sparkles size={26} color={accentColor} />
            )}
          </View>
          {state.text1 ? <Text style={styles.title}>{state.text1}</Text> : null}
          {state.text2 ? (
            <Text style={styles.message}>{state.text2}</Text>
          ) : null}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 5, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: {width: 0, height: 12},
        shadowOpacity: 0.42,
        shadowRadius: 20,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: colors.cream,
    fontSize: 16.5,
    fontFamily: fonts.bold,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  message: {
    color: colors.textSecondary,
    fontSize: 13,
    fontFamily: fonts.regular,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
});
