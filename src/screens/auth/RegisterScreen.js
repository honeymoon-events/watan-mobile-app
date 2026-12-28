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
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Gift,
  Mail,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import BrandBackdrop from '../../components/BrandBackdrop';
import CountryCodePicker from '../../components/CountryCodePicker';
import GradientBox from '../../components/GradientBox';
import SearchableDropdown from '../../components/SearchableDropdown';
import {showToast} from '../../components/Toast';
import WatanLogo from '../../components/WatanLogo';
import {DEFAULT_COUNTRY} from '../../data/countryCodes';
import {locations} from '../../data/locations';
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

const branchOptions = locations.map(b => ({
  value: b.id,
  label: b.name,
  subtitle: b.address,
}));

const genderOptions = [
  {value: 'Prefer not to say', label: 'Gender (Optional)'},
  {value: 'Male', label: 'Male'},
  {value: 'Female', label: 'Female'},
];

export default function RegisterScreen({navigation}) {
  const dispatch = useDispatch();
  const authReturnToGuest = useSelector(state => state.auth.authReturnToGuest);
  const selectedBranchId = useSelector(state => state.cart.selectedBranchId);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [phoneInput, setPhoneInput] = useState('');
  const [preferredBranchId, setPreferredBranchId] = useState(
    selectedBranchId || 'southall',
  );
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Prefer not to say');
  const [referralCode, setReferralCode] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  async function handleRegister() {
    if (!fullName.trim()) {
      showToast('error', 'Missing Name', 'Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showToast('error', 'Invalid Email', 'Please enter a valid email address.');
      return;
    }
    const e164 = normalizePhoneForCountry(phoneInput, country.dialCode);
    if (!e164) {
      showToast(
        'error',
        'Invalid Mobile',
        `Enter a valid ${country.name} (${country.dialCode}) mobile number.`,
      );
      return;
    }
    if (!agreedTerms) {
      showToast(
        'error',
        'Terms Required',
        'Please agree to the Terms & Conditions and Privacy Policy.',
      );
      return;
    }

    setLoading(true);
    const profileDraft = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: e164,
      preferredBranchId,
      dob: dob.trim(),
      gender,
      referralCode: referralCode.trim().toUpperCase(),
    };

    try {
      await sendMsg91Otp(e164);
      showToast('success', 'OTP Sent', `6-digit SMS code sent to ${e164}.`);
      navigation.navigate('Otp', {
        phone: e164,
        provider: 'msg91',
        mode: 'register',
        profileDraft,
      });
    } catch (err) {
      showToast('error', 'Registration Error', err.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (authReturnToGuest) {
      dispatch(enterGuestMode());
    }
  }

  return (
    <BrandBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={handleBack}
                activeOpacity={0.8}>
                <ArrowLeft size={20} color={colors.gold} />
              </TouchableOpacity>
              <WatanLogo compact showDivider={false} />
              <View style={styles.topSpacer} />
            </View>

            <View style={styles.promoPill}>
              <Sparkles size={12} color={colors.gold} />
              <Text style={styles.promoText}>
                {appConfig.pages?.register?.headerSubtitle ||
                  appConfig.registerPromoPill}
              </Text>
            </View>

            <Text style={styles.title}>
              {appConfig.pages?.register?.headerTitle ||
                appConfig.registerTitle}
            </Text>

            <View style={styles.card}>
              <View style={styles.inputRow}>
                <User size={16} color={colors.gold} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Full Name"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>

              <View style={styles.inputRow}>
                <Mail size={16} color={colors.gold} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email Address"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <View style={[styles.inputRow, {paddingLeft: 2}]}>
                <CountryCodePicker
                  selectedCountry={country}
                  onSelect={setCountry}
                />
                <TextInput
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  placeholder={country.placeholder || 'Mobile Number'}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={15}
                  style={styles.input}
                />
              </View>

              <SearchableDropdown
                label="Preferred Restaurant"
                options={branchOptions}
                selectedValue={preferredBranchId}
                onSelect={setPreferredBranchId}
                placeholder="Preferred Restaurant"
                leftIcon={<UtensilsCrossed size={16} color={colors.gold} />}
              />

              <View style={styles.inputRow}>
                <Calendar size={16} color={colors.gold} />
                <TextInput
                  value={dob}
                  onChangeText={setDob}
                  placeholder="Date of Birth (DD / MM / YYYY)"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>

              <SearchableDropdown
                label="Gender (Optional)"
                options={genderOptions}
                selectedValue={gender}
                onSelect={setGender}
                placeholder="Gender (Optional)"
                leftIcon={<Users size={16} color={colors.gold} />}
                searchable={false}
              />

              <View style={styles.inputRow}>
                <Gift size={16} color={colors.gold} />
                <TextInput
                  value={referralCode}
                  onChangeText={setReferralCode}
                  placeholder="Referral Code (Optional)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  style={styles.input}
                />
              </View>

              <TouchableOpacity
                style={styles.termsRow}
                onPress={() => setAgreedTerms(!agreedTerms)}
                activeOpacity={0.8}>
                <View
                  style={[
                    styles.checkbox,
                    agreedTerms && styles.checkboxChecked,
                  ]}>
                  {agreedTerms ? (
                    <Check size={14} color={colors.background} />
                  ) : null}
                </View>
                <Text style={styles.termsText}>
                  I agree to the{' '}
                  <Text style={styles.termsLink}>Terms</Text> &{' '}
                  <Text style={styles.termsLink}>Privacy Policy</Text> *
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.9}>
                <GradientBox style={styles.primaryBtn}>
                  {loading ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>Create Account</Text>
                      <ArrowRight size={18} color={colors.background} />
                    </>
                  )}
                </GradientBox>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.footerLink}
              onPress={() => navigation.navigate('SignIn')}>
              <Text style={styles.footerMuted}>
                Already have an account?{' '}
                <Text style={styles.footerGold}>Sign In</Text>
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
  flex: {flex: 1},
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 16,
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topSpacer: {width: 44},
  promoPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 6,
  },
  promoText: {
    color: colors.gold,
    fontSize: 10.5,
    fontFamily: fonts.bold,
    letterSpacing: 0.8,
  },
  title: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  inputRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  countryToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  countryBtn: {
    flex: 1,
    minHeight: 38,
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
  input: {
    flex: 1,
    color: colors.cream,
    fontSize: 14,
    minHeight: 44,
  },
  flag: {fontSize: 16},
  prefix: {
    color: colors.cream,
    fontFamily: fonts.bold,
    fontSize: 14,
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 36,
    marginTop: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.gold,
  },
  termsText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
  },
  termsLink: {
    color: colors.gold,
    textDecorationLine: 'underline',
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  primaryBtnText: {
    color: colors.background,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
  footerLink: {
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  footerMuted: {
    color: colors.textSecondary,
    fontSize: 13.5,
  },
  footerGold: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
});
