import React, {useEffect, useMemo, useState} from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {launchImageLibrary} from 'react-native-image-picker';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Image as ImageIcon,
  Lock,
  Mail,
  Phone,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import CustomDialog from '../../components/CustomDialog';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import {getBranchById, locations} from '../../data/locations';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {
  buildLiveLocationsList,
  subscribeLiveLocations,
} from '../../services/dietaryConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {getUserInitials} from '../../utils/userInitials';
import {
  setPreferredBranch,
  updateProfileFields,
} from '../../store/authSlice';
import {setSelectedBranch} from '../../store/cartSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const AVATAR_THEMES = [
  {id: 'gold', color: '#B8892B', label: 'Royal Gold'},
  {id: 'obsidian', color: '#1A1814', label: 'Obsidian'},
  {id: 'bronze', color: '#7A5421', label: 'Deep Bronze'},
  {id: 'espresso', color: '#3E2723', label: 'Espresso'},
  {id: 'emerald', color: '#1B4332', label: 'Heritage Green'},
];

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export default function EditProfileScreen({navigation}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const {user, preferredBranchId} = useSelector(state => state.auth);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [dob, setDob] = useState(user?.dateOfBirth || '');
  const [branchId, setBranchId] = useState(preferredBranchId || 'southall');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [avatarColor, setAvatarColor] = useState(
    user?.avatarColor || '#B8892B',
  );

  const [genderDialog, setGenderDialog] = useState(false);
  const [branchDialog, setBranchDialog] = useState(false);
  const [photoDialog, setPhotoDialog] = useState(false);
  const [dobModal, setDobModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locationOverrides, setLocationOverrides] = useState({});
  const liveLocations = useMemo(
    () => buildLiveLocationsList(locations, locationOverrides),
    [locationOverrides],
  );

  useEffect(() => subscribeLiveLocations(setLocationOverrides), []);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  useEffect(() => subscribeAppConfig(setAppConfig), []);

  // Date of Birth selector state
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({length: 90}, (_, i) => currentYear - 10 - i),
    [currentYear],
  );
  const [pickDay, setPickDay] = useState(1);
  const [pickMonth, setPickMonth] = useState(0);
  const [pickYear, setPickYear] = useState(1998);

  const daysInSelectedMonth = useMemo(
    () => new Date(pickYear, pickMonth + 1, 0).getDate(),
    [pickYear, pickMonth],
  );

  function selectMonth(monthIdx) {
    setPickMonth(monthIdx);
    const maxDays = new Date(pickYear, monthIdx + 1, 0).getDate();
    if (pickDay > maxDays) {
      setPickDay(maxDays);
    }
  }

  function selectYear(year) {
    setPickYear(year);
    const maxDays = new Date(year, pickMonth + 1, 0).getDate();
    if (pickDay > maxDays) {
      setPickDay(maxDays);
    }
  }

  const emailLocked = Boolean(user?.email);
  const selectedBranch = getBranchById(branchId);

  const initials = getUserInitials(fullName || user?.fullName || 'Watan Guest');

  function openDobPicker() {
    if (dob && dob.includes('/')) {
      const parts = dob.split('/');
      const d = Number(parts[0]);
      const m = Number(parts[1]) - 1;
      const y = Number(parts[2]);
      if (d >= 1 && d <= 31) {
        setPickDay(d);
      }
      if (m >= 0 && m <= 11) {
        setPickMonth(m);
      }
      if (y >= 1920 && y <= currentYear) {
        setPickYear(y);
      }
    }
    setDobModal(true);
  }

  function confirmDob() {
    const safeDay = Math.min(pickDay, daysInSelectedMonth);
    const dd = String(safeDay).padStart(2, '0');
    const mm = String(pickMonth + 1).padStart(2, '0');
    setDob(`${dd}/${mm}/${pickYear}`);
    setDobModal(false);
  }

  async function syncLocalProfileCache(patch) {
    const activePhone = (patch.phone || user?.phone || '').replace(/\s+/g, '');
    if (!activePhone) {
      return;
    }
    const localKey = `@watan_profile_${activePhone}`;
    try {
      const raw = await AsyncStorage.getItem(localKey);
      const prev = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(
        localKey,
        JSON.stringify({...prev, ...user, ...patch}),
      );
    } catch {
      // ignore cache errors
    }
  }

  async function persistAvatarUpdates(nextUrl, nextColor) {
    const patch = {avatarUrl: nextUrl, avatarColor: nextColor};
    dispatch(updateProfileFields(patch));
    await syncLocalProfileCache(patch);
    const uid =
      user?.uid || (isFirebaseConfigured() ? auth().currentUser?.uid : null);
    if (isFirebaseConfigured() && uid) {
      await firestore()
        .collection('users')
        .doc(uid)
        .set(patch, {merge: true})
        .catch(() => {});
    }
  }

  async function handlePickFromGallery() {
    try {
      const res = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.65,
        maxWidth: 360,
        maxHeight: 360,
        includeBase64: true,
      });
      if (res.didCancel) {
        return;
      }
      const asset = res.assets?.[0];
      if (asset?.base64 || asset?.uri) {
        const persistentUri = asset.base64
          ? `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        setAvatarUrl(persistentUri);
        await persistAvatarUpdates(persistentUri, avatarColor);
        setPhotoDialog(false);
        showToast(
          'success',
          'Photo Updated',
          'Your profile photo has been saved to your account.',
        );
      }
    } catch {
      showToast('error', 'Gallery Error', 'Unable to open photo library.');
    }
  }

  async function handleRemovePhoto() {
    setAvatarUrl('');
    await persistAvatarUpdates('', avatarColor);
    setPhotoDialog(false);
    showToast('info', 'Photo Removed', 'Switched back to your monogram avatar.');
  }

  async function handleSave() {
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      showToast('error', 'Name Required', 'Please enter your full name.');
      return;
    }
    setSaving(true);
    const updates = {
      fullName: trimmedName,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      gender: gender.trim(),
      dateOfBirth: dob.trim(),
      preferredBranchId: branchId,
      avatarUrl: avatarUrl.trim(),
      avatarColor,
    };

    try {
      dispatch(updateProfileFields(updates));
      dispatch(setPreferredBranch(branchId));
      dispatch(setSelectedBranch(branchId));
      await syncLocalProfileCache(updates);

      const uid =
        user?.uid || (isFirebaseConfigured() ? auth().currentUser?.uid : null);
      if (isFirebaseConfigured() && uid) {
        await firestore()
          .collection('users')
          .doc(uid)
          .set(updates, {merge: true})
          .catch(() => {});
      }

      showToast(
        'success',
        'Profile Updated',
        'Your personal details have been saved successfully.',
      );
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.safe}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Curved Gradient Header + Avatar scroll cleanly together (never clipped!) */}
        <View style={styles.headerContainer}>
          <LinearGradient
            colors={['#120F0A', '#2B2214', '#B8892B']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={[styles.heroHeader, {paddingTop: insets.top + 8}]}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}>
              <ArrowLeft size={22} color={colors.cream} />
            </TouchableOpacity>
            <Text style={styles.heroTitle}>
              {appConfig.pages?.editProfile?.headerTitle || 'Edit Profile'}
            </Text>
          </LinearGradient>

          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarTouch}
              onPress={() => setPhotoDialog(true)}
              activeOpacity={0.85}>
              <View style={[styles.avatarCircle, {backgroundColor: avatarColor}]}>
                {avatarUrl.trim() ? (
                  <Image
                    source={{uri: avatarUrl.trim()}}
                    style={styles.avatarImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.avatarInitials}>{initials || 'W'}</Text>
                )}
              </View>
              <View style={styles.avatarCamBadge}>
                <Camera size={14} color={colors.background} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setPhotoDialog(true)}>
              <Text style={styles.changePhotoText}>Change profile photo</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formPad}>
          {/* Full Name (Required) */}
          <Text style={styles.label}>
            Full Name <Text style={styles.reqStar}>*</Text>
          </Text>
          <View style={[styles.fieldCard, cardShadow]}>
            <User size={18} color={creamTheme.goldDark} />
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          {/* Email */}
          <Text style={styles.label}>Email</Text>
          <View
            style={[
              styles.fieldCard,
              cardShadow,
              emailLocked && styles.fieldLocked,
            ]}>
            <Mail size={18} color={creamTheme.textMuted} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              editable={!emailLocked}
              placeholder="Enter your email address"
              placeholderTextColor={creamTheme.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, emailLocked && styles.inputLocked]}
            />
            {emailLocked ? <Lock size={16} color={creamTheme.textMuted} /> : null}
          </View>

          {/* Mobile Number (Editable & Required) */}
          <Text style={styles.label}>
            Mobile Number <Text style={styles.reqStar}>*</Text>
          </Text>
          <View style={[styles.fieldCard, cardShadow]}>
            <Phone size={18} color={creamTheme.goldDark} />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+44 7XXX XXXXXX"
              placeholderTextColor={creamTheme.textMuted}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>

          {/* Gender */}
          <Text style={styles.label}>Gender</Text>
          <TouchableOpacity
            style={[styles.fieldCard, cardShadow]}
            onPress={() => setGenderDialog(true)}
            activeOpacity={0.85}>
            <User size={18} color={creamTheme.goldDark} />
            <Text style={[styles.selectText, !gender && styles.placeholderText]}>
              {gender || 'Select gender'}
            </Text>
          </TouchableOpacity>

          {/* Date of Birth (Interactive Picker!) */}
          <Text style={styles.label}>Date of Birth</Text>
          <TouchableOpacity
            style={[styles.fieldCard, cardShadow]}
            onPress={openDobPicker}
            activeOpacity={0.85}>
            <Calendar size={18} color={creamTheme.goldDark} />
            <Text style={[styles.selectText, !dob && styles.placeholderText]}>
              {dob || 'Select date of birth'}
            </Text>
          </TouchableOpacity>

          {/* Preferred Restaurant */}
          <Text style={styles.label}>Preferred Restaurant</Text>
          <TouchableOpacity
            style={[styles.fieldCard, cardShadow]}
            onPress={() => setBranchDialog(true)}
            activeOpacity={0.85}>
            <UtensilsCrossed size={18} color={creamTheme.goldDark} />
            <Text style={styles.selectText}>{selectedBranch.name}</Text>
          </TouchableOpacity>

          {/* Save Changes Button */}
          <TouchableOpacity
            style={styles.saveTouch}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.9}>
            <GradientBox style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Text>
            </GradientBox>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Profile Photo Dialog with REAL Gallery Upload */}
      <CustomDialog
        visible={photoDialog}
        title="Profile Photo"
        confirmLabel="Done"
        onClose={() => setPhotoDialog(false)}>
        <View style={styles.dialogList}>
          <TouchableOpacity
            style={styles.galleryBtn}
            onPress={handlePickFromGallery}
            activeOpacity={0.88}>
            <ImageIcon size={18} color={colors.background} />
            <Text style={styles.galleryBtnText}>Upload from Gallery</Text>
          </TouchableOpacity>

          {avatarUrl ? (
            <TouchableOpacity
              style={styles.removePhotoBtn}
              onPress={handleRemovePhoto}
              activeOpacity={0.85}>
              <Trash2 size={16} color={creamTheme.redText} />
              <Text style={styles.removePhotoText}>Remove Photo</Text>
            </TouchableOpacity>
          ) : null}

          <Text style={styles.label}>Or choose a monogram color</Text>
          <View style={styles.swatchRow}>
            {AVATAR_THEMES.map(theme => {
              const active = avatarColor === theme.color && !avatarUrl;
              return (
                <TouchableOpacity
                  key={theme.id}
                  style={[
                    styles.swatch,
                    {backgroundColor: theme.color},
                    active && styles.swatchActive,
                  ]}
                  onPress={() => {
                    setAvatarUrl('');
                    setAvatarColor(theme.color);
                    persistAvatarUpdates('', theme.color);
                  }}
                />
              );
            })}
          </View>
        </View>
      </CustomDialog>

      {/* Interactive Date of Birth Picker Modal */}
      <Modal
        visible={dobModal}
        transparent
        animationType="slide"
        onRequestClose={() => setDobModal(false)}>
        <View style={styles.dobBackdrop}>
          <View style={styles.dobSheet}>
            <View style={styles.dobHeader}>
              <Text style={styles.dobTitle}>Select Date of Birth</Text>
              <TouchableOpacity onPress={() => setDobModal(false)}>
                <X size={20} color={creamTheme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.pickerCols}>
              <View style={styles.pickerCol}>
                <Text style={styles.colLabel}>DAY</Text>
                <ScrollView
                  style={styles.colScroll}
                  showsVerticalScrollIndicator={false}>
                  {Array.from({length: daysInSelectedMonth}, (_, i) => i + 1).map(d => {
                    const active = d === pickDay;
                    return (
                      <TouchableOpacity
                        key={`d-${d}`}
                        style={[
                          styles.pickItem,
                          active && styles.pickItemActive,
                        ]}
                        onPress={() => setPickDay(d)}>
                        <Text
                          style={[
                            styles.pickText,
                            active && styles.pickTextActive,
                          ]}>
                          {String(d).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.pickerCol}>
                <Text style={styles.colLabel}>MONTH</Text>
                <ScrollView
                  style={styles.colScroll}
                  showsVerticalScrollIndicator={false}>
                  {MONTHS.map((m, idx) => {
                    const active = idx === pickMonth;
                    return (
                      <TouchableOpacity
                        key={m}
                        style={[
                          styles.pickItem,
                          active && styles.pickItemActive,
                        ]}
                        onPress={() => selectMonth(idx)}>
                        <Text
                          style={[
                            styles.pickText,
                            active && styles.pickTextActive,
                          ]}>
                          {m}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.pickerCol}>
                <Text style={styles.colLabel}>YEAR</Text>
                <ScrollView
                  style={styles.colScroll}
                  showsVerticalScrollIndicator={false}>
                  {years.map(y => {
                    const active = y === pickYear;
                    return (
                      <TouchableOpacity
                        key={`y-${y}`}
                        style={[
                          styles.pickItem,
                          active && styles.pickItemActive,
                        ]}
                        onPress={() => selectYear(y)}>
                        <Text
                          style={[
                            styles.pickText,
                            active && styles.pickTextActive,
                          ]}>
                          {y}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <TouchableOpacity onPress={confirmDob} activeOpacity={0.9}>
              <GradientBox style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Confirm Date</Text>
              </GradientBox>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Gender Picker */}
      <CustomDialog
        visible={genderDialog}
        title="Select Gender"
        confirmLabel="Cancel"
        onClose={() => setGenderDialog(false)}>
        <View style={styles.dialogList}>
          {GENDER_OPTIONS.map(opt => {
            const active = opt === gender;
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.dialogRow, active && styles.dialogRowActive]}
                onPress={() => {
                  setGender(opt);
                  setGenderDialog(false);
                }}>
                <Text style={styles.dialogRowTitle}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </CustomDialog>

      {/* Preferred Branch Picker */}
      <CustomDialog
        visible={branchDialog}
        title="Preferred Restaurant"
        confirmLabel="Cancel"
        onClose={() => setBranchDialog(false)}>
        <View style={styles.dialogList}>
          {liveLocations.map(b => {
            const active = b.id === branchId;
            return (
              <TouchableOpacity
                key={b.id}
                style={[styles.dialogRow, active && styles.dialogRowActive]}
                onPress={() => {
                  setBranchId(b.id);
                  setBranchDialog(false);
                }}>
                <Text style={styles.dialogRowTitle}>{b.name}</Text>
                <Text style={styles.dialogRowSub}>{b.address}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </CustomDialog>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  headerContainer: {
    marginBottom: 14,
  },
  heroHeader: {
    paddingHorizontal: 18,
    paddingBottom: 56,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
    marginLeft: 4,
  },
  body: {flex: 1},
  scroll: {
    paddingBottom: 48,
  },
  formPad: {
    paddingHorizontal: 18,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: -46,
    zIndex: 5,
    elevation: 8,
  },
  reqStar: {
    color: creamTheme.redText,
    fontFamily: fonts.bold,
  },
  avatarTouch: {
    position: 'relative',
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3.5,
    borderColor: creamTheme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  avatarImage: {
    width: 92,
    height: 92,
  },
  avatarInitials: {
    color: colors.cream,
    fontSize: 28,
    fontFamily: fonts.extraBold,
  },
  avatarCamBadge: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: creamTheme.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoText: {
    color: creamTheme.goldDark,
    fontSize: 13.5,
    fontFamily: fonts.semiBold,
    marginTop: 8,
  },
  label: {
    color: creamTheme.textSecondary,
    fontSize: 13,
    fontFamily: fonts.semiBold,
    marginBottom: 6,
    marginLeft: 4,
  },
  fieldCard: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: creamTheme.border,
    paddingHorizontal: 14,
    marginBottom: 15,
  },
  fieldLocked: {
    backgroundColor: '#EFEDE7',
  },
  input: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.medium,
    paddingVertical: 11,
  },
  inputLocked: {
    color: creamTheme.textSecondary,
  },
  selectText: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.medium,
  },
  placeholderText: {
    color: creamTheme.textMuted,
  },
  saveTouch: {
    marginTop: 10,
  },
  saveBtn: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: colors.background,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
  dialogList: {
    gap: 10,
    marginBottom: 8,
  },
  galleryBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.gold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  galleryBtnText: {
    color: colors.background,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  removePhotoBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: creamTheme.redBg,
    borderWidth: 1,
    borderColor: 'rgba(197, 48, 48, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  removePhotoText: {
    color: creamTheme.redText,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  swatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchActive: {
    borderColor: colors.gold,
    transform: [{scale: 1.12}],
  },
  dialogRow: {
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 12,
    padding: 12,
  },
  dialogRowActive: {
    borderColor: creamTheme.gold,
    backgroundColor: creamTheme.goldPillBg,
  },
  dialogRowTitle: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  dialogRowSub: {
    color: creamTheme.textMuted,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
  dobBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  dobSheet: {
    backgroundColor: creamTheme.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  dobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  dobTitle: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  pickerCols: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  pickerCol: {
    flex: 1,
  },
  colLabel: {
    color: creamTheme.goldDark,
    fontSize: 11,
    fontFamily: fonts.bold,
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 6,
  },
  colScroll: {
    height: 190,
    backgroundColor: creamTheme.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
  },
  pickItem: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  pickItemActive: {
    backgroundColor: colors.background,
    marginHorizontal: 6,
    borderRadius: 8,
  },
  pickText: {
    color: creamTheme.textSecondary,
    fontSize: 14,
    fontFamily: fonts.medium,
  },
  pickTextActive: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
});
