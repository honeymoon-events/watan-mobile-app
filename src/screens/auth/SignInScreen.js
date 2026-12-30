import React, {useEffect, useState} from 'react';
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
import {useDispatch, useSelector} from 'react-redux';
import BrandBackdrop from '../../components/BrandBackdrop';
import CountryCodePicker from '../../components/CountryCodePicker';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import WatanLogo from '../../components/WatanLogo';
import {DEFAULT_COUNTRY} from '../../data/countryCodes';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {
  normalizePhoneForCountry,
  sendMsg91Otp,
} from '../../services/msg91Service';
import {enterGuestMode} from '../../store/authSlice';
import {colors, fonts} from '../../theme/colors';

export function normalizeUkPhone(raw) {
  return normalizePhoneForCountry(raw, '+44');
}

export default function SignInScreen({navigation}) {
  const dispatch = useDispatch();
  const authReturnToGuest = useSelector(state => state.auth.authReturnToGuest);
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  async function handleContinue() {
    const e164 = normalizePhoneForCountry(phoneInput, country.dialCode);
    if (!e164) {
      showToast(
        'error',
        'Invalid Mobile Number',
        `Enter a valid ${country.name} (${country.dialCode}) mobile number.`,
      );
      return;
    }

    setLoading(true);
    try {
      await sendMsg91Otp(e164);
      showToast('success', 'OTP Sent', `6-digit SMS code sent to ${e164}.`);
      navigation.navigate('Otp', {
        phone: e164,
        provider: 'msg91',
        mode: 'signin',
      });
    } catch (err) {
      showToast('error', 'OTP Failed', err.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  }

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
              onPress={() => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else if (authReturnToGuest) {
                  dispatch(enterGuestMode());
                }
              }}
              activeOpacity={0.8}>
              <ArrowLeft size={20} color={colors.gold} />
            </TouchableOpacity>

            <WatanLogo />

            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {appConfig.pages?.signin?.headerTitle || appConfig.signInTitle}
              </Text>
              <Text style={styles.cardSub}>
                {(() => {
                  const sub =
                    appConfig.pages?.signin?.headerSubtitle ||
                    appConfig.signInSubtitle ||
                    '';
                  if (!sub || /\bUK\b/i.test(sub)) {
                    return 'Enter your mobile number to receive a secure SMS verification code.';
                  }
                  return sub;
                })()}
              </Text>

              <Text style={styles.label}>Mobile Number</Text>
              <View style={styles.phoneRow}>
                <CountryCodePicker
                  selectedCountry={country}
                  onSelect={setCountry}
                />
                <TextInput
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  placeholder={country.placeholder || '7700 900123'}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={15}
                  style={styles.phoneInput}
                />
              </View>

              <TouchableOpacity
                onPress={handleContinue}
                disabled={loading}
                activeOpacity={0.9}
                style={{marginTop: 18}}>
                <GradientBox style={styles.primaryBtn}>
                  {loading ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>
                        {appConfig.pages?.signin?.primaryCta ||
                          appConfig.signInBtn}
                      </Text>
                      <ArrowRight size={18} color={colors.background} />
                    </>
                  )}
                </GradientBox>
              </TouchableOpacity>

              <Text style={styles.legalText}>
                By continuing, you agree to Watan&apos;s{' '}
                <Text
                  style={styles.legalLink}
                  onPress={() => navigation.navigate('Terms')}>
                  Terms &amp; Conditions
                </Text>{' '}
                and{' '}
                <Text
                  style={styles.legalLink}
                  onPress={() => navigation.navigate('PrivacyPolicy')}>
                  Privacy Policy
                </Text>
                .
              </Text>
            </View>

            <View style={styles.links}>
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => navigation.navigate('Register')}>
                <Text style={styles.linkMuted}>
                  Don't have an account?{' '}
                  <Text style={styles.linkGold}>
                    {appConfig.pages?.signin?.secondaryCta || 'Register Now'}
                  </Text>
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => dispatch(enterGuestMode())}>
                <Text style={styles.guestText}>Browse menu as guest →</Text>
              </TouchableOpacity>
            </View>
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
  cardTitle: {
    color: colors.cream,
    fontSize: 26,
    fontFamily: fonts.bold,
    textAlign: 'center',
  },
  cardSub: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  label: {
    color: colors.cream,
    fontSize: 13,
    fontFamily: fonts.semiBold,
    marginBottom: 8,
  },
  countryToggle: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  countryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryBtnActive: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(212, 178, 117, 0.14)',
  },
  countryBtnText: {
    color: colors.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.semiBold,
  },
  countryBtnTextActive: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    marginRight: 10,
  },
  flag: {fontSize: 16},
  prefixText: {
    color: colors.cream,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  phoneInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 16,
    minHeight: 48,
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
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  links: {
    marginTop: 24,
    alignItems: 'center',
    gap: 10,
  },
  linkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  linkMuted: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  linkGold: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  legalText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: fonts.regular,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 14,
  },
  legalLink: {
    color: colors.gold,
    fontFamily: fonts.semiBold,
    textDecorationLine: 'underline',
  },
  guestText: {
    color: colors.gold,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
});
