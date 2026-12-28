import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowLeft, ArrowRight} from 'lucide-react-native';
import {useDispatch} from 'react-redux';
import BrandBackdrop from '../../components/BrandBackdrop';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import WatanLogo from '../../components/WatanLogo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {resendMsg91Otp, verifyMsg91Otp} from '../../services/msg91Service';
import {saveSessionToken} from '../../services/secureStorage';
import {setUser} from '../../store/authSlice';
import {
  hydrateCart,
  resetCartForUser,
  setSelectedBranch,
  setWishlistIds,
} from '../../store/cartSlice';
import {loadCartState} from '../../store/cartSyncState';
import {setOrders} from '../../store/ordersSlice';
import {colors, fonts} from '../../theme/colors';

export default function OtpScreen({navigation, route}) {
  const dispatch = useDispatch();
  const {
    phone = '+44 7700 900123',
    confirmation: initialConfirmation,
    provider,
    mode,
    profileDraft,
  } = route.params || {};

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(initialConfirmation);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  const inputRefs = useRef([]);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) {
      return undefined;
    }
    const timer = setInterval(() => setCountdown(c => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  function handleDigitChange(index, value) {
    const clean = value.replace(/[^\d]/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyPress(index, key) {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function handleResend() {
    if (countdown > 0) {
      return;
    }
    try {
      if (provider === 'msg91') {
        await resendMsg91Otp(phone);
      } else if (isFirebaseConfigured()) {
        const nextConf = await auth().signInWithPhoneNumber(phone);
        setConfirmation(nextConf);
      }
      setCountdown(30);
      showToast('success', 'OTP Sent', `A new 6-digit code was sent to ${phone}.`);
    } catch (err) {
      showToast('error', 'Resend Failed', err.message || 'Try again shortly.');
    }
  }

  async function handleVerify() {
    const code = digits.join('');
    if (code.length < 6) {
      showToast('error', 'Incomplete Code', 'Enter all 6 digits.');
      return;
    }

    setLoading(true);
    try {
      const normalizedDigits = phone.replace(/[^\d]/g, '');
      let uid = `watan-${normalizedDigits || Date.now()}`;
      if (provider === 'msg91') {
        await verifyMsg91Otp(phone, code);
        if (isFirebaseConfigured() && !auth().currentUser) {
          await auth().signInAnonymously().catch(() => null);
        }
      } else if (confirmation) {
        const credential = await confirmation.confirm(code);
        uid = credential.user.uid;
      } else if (code !== '123456') {
        showToast('error', 'Invalid Test OTP', 'Enter 123456 to continue in preview mode.');
        setLoading(false);
        return;
      }

      let userProfile = {
        uid,
        fullName: profileDraft?.fullName || 'Watan Guest',
        email: profileDraft?.email || '',
        phone,
        preferredBranchId: profileDraft?.preferredBranchId || 'southall',
        loyaltyPoints: mode === 'register' ? 100 : 780,
      };

      const localKey = `@watan_profile_${phone.replace(/\s+/g, '')}`;

      if (isFirebaseConfigured()) {
        const userRef = firestore().collection('users').doc(uid);
        const existingSnap = await userRef.get().catch(() => null);
        if (existingSnap && existingSnap.exists()) {
          const existingData = existingSnap.data() || {};
          userProfile = {
            ...existingData,
            uid,
            phone: existingData.phone || phone,
            ...(profileDraft?.fullName ? {fullName: profileDraft.fullName} : {}),
            ...(profileDraft?.email ? {email: profileDraft.email} : {}),
          };
          await userRef.set({uid, phone: userProfile.phone}, {merge: true}).catch(() => {});
        } else {
          await userRef.set(userProfile, {merge: true}).catch(() => {});
        }
      } else {
        // Preview/local fallback: restore previously saved profile & photo for this phone
        const rawSaved = await AsyncStorage.getItem(localKey).catch(() => null);
        if (rawSaved && mode !== 'register') {
          const parsed = JSON.parse(rawSaved);
          userProfile = {
            ...parsed,
            uid: parsed.uid || uid,
            phone,
          };
        } else {
          await AsyncStorage.setItem(localKey, JSON.stringify(userProfile)).catch(
            () => {},
          );
        }
      }

      await AsyncStorage.setItem(localKey, JSON.stringify(userProfile)).catch(
        () => {},
      );
      await saveSessionToken({uid: userProfile.uid, phone});

      const userCartKey = userProfile.uid || phone;
      if (mode === 'register') {
        // Brand-new account: never inherit a previous user's wishlist or saved cart
        dispatch(setWishlistIds([]));
      } else {
        const savedUserCart = await loadCartState(userCartKey);
        if (savedUserCart) {
          dispatch(hydrateCart(savedUserCart));
        } else {
          dispatch(resetCartForUser());
        }
      }
      dispatch(setOrders([]));
      dispatch(setSelectedBranch(userProfile.preferredBranchId || 'southall'));
      dispatch(setUser(userProfile));
      showToast(
        'success',
        mode === 'register' ? 'Welcome to Watan!' : 'Welcome Back!',
        `Signed in as ${userProfile.fullName || phone}`,
      );
    } catch (err) {
      showToast(
        'error',
        'Verification Failed',
        err.message || 'Invalid OTP code. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  const maskedPhone = phone.replace(/(\+\d{2}\d{3})\d{3}(\d+)/, '$1 ••• $2');

  return (
    <BrandBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{flex: 1}}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}>
              <ArrowLeft size={20} color={colors.gold} />
            </TouchableOpacity>

            <WatanLogo />

            <View style={styles.card}>
              <Text style={styles.title}>
                {appConfig.pages?.otp?.headerTitle ? (
                  appConfig.pages.otp.headerTitle
                ) : (
                  <>
                    {appConfig.otpTitle}{' '}
                    <Text style={styles.titleItalic}>
                      {appConfig.otpTitleAccent}
                    </Text>
                  </>
                )}
              </Text>
              <View style={styles.subRow}>
                <Text style={styles.subText}>
                  Enter the 6-digit code sent to{' '}
                  <Text style={styles.phoneHighlight}>{maskedPhone}</Text>
                </Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                  <Text style={styles.editLink}>Edit</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.otpRow}>
                {digits.map((d, idx) => (
                  <TextInput
                    key={idx}
                    ref={el => {
                      inputRefs.current[idx] = el;
                    }}
                    value={d}
                    onChangeText={val => handleDigitChange(idx, val)}
                    onKeyPress={({nativeEvent}) =>
                      handleKeyPress(idx, nativeEvent.key)
                    }
                    keyboardType="number-pad"
                    maxLength={1}
                    style={[styles.otpBox, d ? styles.otpBoxFilled : null]}
                    textAlign="center"
                  />
                ))}
              </View>

              {!confirmation && provider !== 'msg91' ? (
                <TouchableOpacity
                  style={styles.testOtpBanner}
                  onPress={() => setDigits(['1', '2', '3', '4', '5', '6'])}
                  activeOpacity={0.8}>
                  <Text style={styles.testOtpText}>
                    Preview Mode · Test OTP: <Text style={styles.testOtpCode}>123456</Text> (Tap to fill)
                  </Text>
                </TouchableOpacity>
              ) : null}

              <Text style={styles.timerText}>
                {countdown > 0
                  ? `Resend in 00:${String(countdown).padStart(2, '0')}`
                  : 'You can now resend the code'}
              </Text>

              <TouchableOpacity
                onPress={handleVerify}
                disabled={loading}
                activeOpacity={0.9}>
                <GradientBox style={styles.primaryBtn}>
                  {loading ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>
                        {appConfig.pages?.otp?.primaryCta ||
                          'Verify & Continue'}
                      </Text>
                      <ArrowRight size={18} color={colors.background} />
                    </>
                  )}
                </GradientBox>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.resendRow}
              onPress={handleResend}
              disabled={countdown > 0}>
              <Text style={styles.resendMuted}>
                Didn't receive the code?{' '}
                <Text
                  style={[
                    styles.resendGold,
                    countdown > 0 && {opacity: 0.45},
                  ]}>
                  Resend via SMS
                </Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </BrandBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  card: {
    marginTop: 26,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  title: {
    color: colors.cream,
    fontSize: 26,
    fontFamily: fonts.bold,
  },
  titleItalic: {
    color: colors.gold,
    fontFamily: fonts.boldItalic,
  },
  subRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 20,
  },
  subText: {
    color: colors.textSecondary,
    fontSize: 13.5,
  },
  phoneHighlight: {
    color: colors.cream,
    fontFamily: fonts.bold,
  },
  editLink: {
    color: colors.gold,
    fontSize: 13.5,
    fontFamily: fonts.bold,
    textDecorationLine: 'underline',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.cream,
    fontSize: 20,
    fontFamily: fonts.bold,
  },
  otpBoxFilled: {
    borderColor: colors.gold,
  },
  timerText: {
    color: colors.gold,
    fontSize: 12.5,
    marginBottom: 18,
  },
  testOtpBanner: {
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.4)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  testOtpText: {
    color: colors.cream,
    fontSize: 12.5,
  },
  testOtpCode: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: colors.background,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
  resendRow: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  resendMuted: {
    color: colors.textSecondary,
    fontSize: 13.5,
  },
  resendGold: {
    color: colors.gold,
    fontFamily: fonts.bold,
    textDecorationLine: 'underline',
  },
});
