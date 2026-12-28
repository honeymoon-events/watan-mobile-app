import React, {useEffect, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import CustomDialog from '../../components/CustomDialog';
import AddressAutocompleteInput from '../../components/AddressAutocompleteInput';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {
  addSavedAddress,
  removeSavedAddress,
  setDefaultAddress,
  updateSavedAddress,
} from '../../store/authSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

const LABELS = ['Home', 'Work', 'Other'];

export default function SavedAddressesScreen({navigation, route}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const {savedAddresses = [], user} = useSelector(state => state.auth);

  const initialEdit = route?.params?.editAddr || null;
  const initialMode =
    route?.params?.initialMode === 'form' || initialEdit ? 'form' : 'list';

  const [mode, setMode] = useState(initialMode); // 'list' | 'form'
  const [editingId, setEditingId] = useState(initialEdit?.id || null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const [country, setCountry] = useState(initialEdit?.country || 'United Kingdom');
  const [fullName, setFullName] = useState(
    initialEdit?.fullName || user?.fullName || '',
  );
  const [phone, setPhone] = useState(initialEdit?.phone || user?.phone || '');
  const [label, setLabel] = useState(initialEdit?.label || 'Home');
  const [line1, setLine1] = useState(initialEdit?.line1 || '');
  const [area, setArea] = useState(initialEdit?.area || '');
  const [landmark, setLandmark] = useState(initialEdit?.landmark || '');
  const [postcode, setPostcode] = useState(initialEdit?.postcode || '');
  const [city, setCity] = useState(initialEdit?.city || 'London');
  const [county, setCounty] = useState(initialEdit?.county || 'Greater London');
  const [instructions, setInstructions] = useState(
    initialEdit?.instructions || '',
  );
  const [isDefault, setIsDefault] = useState(
    initialEdit ? Boolean(initialEdit.isDefault) : true,
  );

  function openAddForm() {
    setEditingId(null);
    setCountry('United Kingdom');
    setFullName(user?.fullName || '');
    setPhone(user?.phone || '');
    setLabel('Home');
    setLine1('');
    setArea('');
    setLandmark('');
    setPostcode('');
    setCity('London');
    setCounty('Greater London');
    setInstructions('');
    setIsDefault(savedAddresses.length === 0);
    setMode('form');
  }

  function openEditForm(addr) {
    setEditingId(addr.id);
    setCountry(addr.country || 'United Kingdom');
    setFullName(addr.fullName || user?.fullName || '');
    setPhone(addr.phone || user?.phone || '');
    setLabel(addr.label || 'Home');
    setLine1(addr.line1 || '');
    setArea(addr.area || '');
    setLandmark(addr.landmark || '');
    setPostcode(addr.postcode || '');
    setCity(addr.city || 'London');
    setCounty(addr.county || 'Greater London');
    setInstructions(addr.instructions || '');
    setIsDefault(Boolean(addr.isDefault));
    setMode('form');
  }

  function syncAddressesToFirestore(nextList) {
    const uid =
      user?.uid || (isFirebaseConfigured() ? auth().currentUser?.uid : null);
    if (isFirebaseConfigured() && uid) {
      firestore()
        .collection('users')
        .doc(uid)
        .set({savedAddresses: nextList}, {merge: true})
        .catch(() => {});
    }
    const activePhone = (user?.phone || '').replace(/\s+/g, '');
    if (activePhone) {
      const localKey = `@watan_profile_${activePhone}`;
      AsyncStorage.getItem(localKey)
        .then(raw => {
          const prev = raw ? JSON.parse(raw) : {};
          return AsyncStorage.setItem(
            localKey,
            JSON.stringify({...prev, savedAddresses: nextList}),
          );
        })
        .catch(() => {});
    }
  }

  function handleSave() {
    if (!fullName.trim() || !phone.trim() || !line1.trim() || !postcode.trim()) {
      showToast(
        'error',
        'Required Fields',
        'Please enter Full Name, Mobile Number, Street/Flat Address, and Postcode.',
      );
      return;
    }

    const payload = {
      id: editingId || `addr-${Date.now()}`,
      country: country.trim() || 'United Kingdom',
      fullName: fullName.trim(),
      phone: phone.trim(),
      label: label.trim() || 'Home',
      line1: line1.trim(),
      area: area.trim(),
      landmark: landmark.trim(),
      postcode: postcode.trim().toUpperCase(),
      city: city.trim() || 'London',
      county: county.trim() || 'Greater London',
      instructions: instructions.trim(),
      isDefault,
    };

    if (editingId) {
      dispatch(updateSavedAddress(payload));
      const nextList = savedAddresses.map(a =>
        a.id === payload.id
          ? {...a, ...payload}
          : payload.isDefault
            ? {...a, isDefault: false}
            : a,
      );
      syncAddressesToFirestore(nextList);
      showToast('success', 'Address Updated', `${payload.label} address saved.`);
    } else {
      dispatch(addSavedAddress(payload));
      const base = payload.isDefault
        ? savedAddresses.map(a => ({...a, isDefault: false}))
        : savedAddresses;
      syncAddressesToFirestore([payload, ...base]);
      showToast('success', 'Address Added', `${payload.label} address saved.`);
    }
    if (route?.params?.returnOnSave) {
      navigation.goBack();
      return;
    }
    setMode('list');
  }

  return (
    <View style={styles.safe}>
      <LinearGradient
        colors={['#120F0A', '#2B2214', '#B8892B']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={[styles.header, {paddingTop: insets.top + 10}]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => (mode === 'form' ? setMode('list') : navigation.goBack())}
            activeOpacity={0.8}>
            <ArrowLeft size={22} color={colors.cream} />
          </TouchableOpacity>
          {mode === 'list' ? (
            <TouchableOpacity
              style={styles.addHeaderBtn}
              onPress={openAddForm}
              activeOpacity={0.85}>
              <Plus size={16} color={colors.background} />
              <Text style={styles.addHeaderText}>Add New</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setMode('list')} activeOpacity={0.8}>
              <Text style={styles.cancelLink}>CANCEL</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.headerTitle}>
          {mode === 'form'
            ? editingId
              ? 'Edit your delivery address'
              : 'Add a delivery address'
            : appConfig.pages?.addresses?.headerTitle || 'Saved Addresses'}
        </Text>
      </LinearGradient>

      {mode === 'list' ? (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          {savedAddresses.length === 0 ? (
            <View style={styles.emptyBox}>
              <MapPin size={30} color={creamTheme.goldDark} />
              <Text style={styles.emptyTitle}>No saved addresses yet</Text>
              <Text style={styles.emptySub}>
                Add your home or work address for faster checkout.
              </Text>
            </View>
          ) : (
            savedAddresses.map(addr => (
              <View
                key={addr.id}
                style={[
                  styles.addrCard,
                  cardShadow,
                  addr.isDefault && styles.addrCardDefault,
                ]}>
                <View style={styles.addrTopRow}>
                  <View style={styles.labelPill}>
                    <MapPin size={12} color={creamTheme.goldDark} />
                    <Text style={styles.labelPillText}>
                      {addr.label || 'Saved'}
                    </Text>
                  </View>
                  {addr.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <CheckCircle2 size={12} color={creamTheme.greenText} />
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  ) : null}
                </View>

                {addr.fullName ? (
                  <Text style={styles.addrName}>{addr.fullName}</Text>
                ) : null}
                <Text style={styles.addrLine}>
                  {[addr.line1, addr.area, addr.landmark]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
                <Text style={styles.addrLine}>
                  {[addr.city, addr.county, addr.postcode]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
                {addr.phone ? (
                  <Text style={styles.addrMeta}>Phone: {addr.phone}</Text>
                ) : null}
                {addr.instructions ? (
                  <Text style={styles.addrNote}>
                    Note: {addr.instructions}
                  </Text>
                ) : null}

                <View style={styles.addrActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => openEditForm(addr)}>
                    <Edit3 size={14} color={creamTheme.goldDark} />
                    <Text style={styles.actionBtnText}>Edit</Text>
                  </TouchableOpacity>

                  {!addr.isDefault ? (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => {
                        dispatch(setDefaultAddress(addr.id));
                        syncAddressesToFirestore(
                          savedAddresses.map(a => ({
                            ...a,
                            isDefault: a.id === addr.id,
                          })),
                        );
                        showToast(
                          'success',
                          'Default Updated',
                          `${addr.label} set as default delivery address.`,
                        );
                      }}>
                      <Check size={14} color={creamTheme.goldDark} />
                      <Text style={styles.actionBtnText}>Set Default</Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => setPendingDelete(addr)}>
                    <Trash2 size={14} color={creamTheme.redText} />
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          <TouchableOpacity onPress={openAddForm} activeOpacity={0.9}>
            <GradientBox style={styles.primaryBtn}>
              <Plus size={18} color={colors.background} />
              <Text style={styles.primaryBtnText}>Add New Delivery Address</Text>
            </GradientBox>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.fieldLabel}>Search Address with Google</Text>
          <AddressAutocompleteInput
            placeholder="Search UK street, building or postcode..."
            onSelectAddress={details => {
              if (details.line1) {
                setLine1(details.line1);
              }
              if (details.area) {
                setArea(details.area);
              }
              if (details.city) {
                setCity(details.city);
              }
              if (details.county) {
                setCounty(details.county);
              }
              if (details.postcode) {
                setPostcode(details.postcode);
              }
              showToast(
                'success',
                'Address Found',
                'Address fields filled from Google Places.',
              );
            }}
          />

          <Text style={styles.fieldLabel}>Country / Region</Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={country}
              onChangeText={setCountry}
              placeholder="United Kingdom"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>
            Full name (First and Last name) <Text style={styles.reqStar}>*</Text>
          </Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g. Tariq Khan"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
            {fullName ? (
              <TouchableOpacity onPress={() => setFullName('')}>
                <X size={16} color={creamTheme.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.fieldLabel}>
            Mobile number <Text style={styles.reqStar}>*</Text>
          </Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+44 7XXX XXXXXX"
              placeholderTextColor={creamTheme.textMuted}
              keyboardType="phone-pad"
              style={styles.input}
            />
            {phone ? (
              <TouchableOpacity onPress={() => setPhone('')}>
                <X size={16} color={creamTheme.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={styles.helperText}>May be used to assist delivery</Text>

          <Text style={styles.fieldLabel}>Address Label</Text>
          <View style={styles.chipRow}>
            {LABELS.map(item => {
              const active = label === item;
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.labelChip, active && styles.labelChipActive]}
                  onPress={() => setLabel(item)}>
                  <Text
                    style={[
                      styles.labelChipText,
                      active && styles.labelChipTextActive,
                    ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>
            Flat, House no., Building, Apartment{' '}
            <Text style={styles.reqStar}>*</Text>
          </Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={line1}
              onChangeText={setLine1}
              placeholder="House / flat number & building"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>Area, Street, Road</Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={area}
              onChangeText={setArea}
              placeholder="Street or neighbourhood name"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>Landmark (optional)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={landmark}
              onChangeText={setLandmark}
              placeholder="e.g. Near Southall Broadway"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>
                Postcode <Text style={styles.reqStar}>*</Text>
              </Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={postcode}
                  onChangeText={setPostcode}
                  placeholder="UB1 1LR"
                  placeholderTextColor={creamTheme.textMuted}
                  autoCapitalize="characters"
                  style={styles.input}
                />
              </View>
            </View>
            <View style={styles.col}>
              <Text style={styles.fieldLabel}>Town / City</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder="London"
                  placeholderTextColor={creamTheme.textMuted}
                  style={styles.input}
                />
              </View>
            </View>
          </View>

          <Text style={styles.fieldLabel}>County / Borough</Text>
          <View style={styles.inputWrap}>
            <TextInput
              value={county}
              onChangeText={setCounty}
              placeholder="Greater London"
              placeholderTextColor={creamTheme.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>
            Delivery instructions (optional)
          </Text>
          <View style={[styles.inputWrap, styles.inputMulti]}>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Gate code, ring bell, leave at porch..."
              placeholderTextColor={creamTheme.textMuted}
              multiline
              style={[styles.input, styles.textArea]}
            />
          </View>

          <TouchableOpacity
            style={styles.defaultToggle}
            onPress={() => setIsDefault(d => !d)}
            activeOpacity={0.8}>
            <View
              style={[styles.checkbox, isDefault && styles.checkboxChecked]}>
              {isDefault ? <Check size={14} color={colors.background} /> : null}
            </View>
            <Text style={styles.defaultToggleText}>
              Make this my default address
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleSave} activeOpacity={0.9}>
            <GradientBox style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>
                {editingId ? 'Save Changes' : 'Use this address'}
              </Text>
            </GradientBox>
          </TouchableOpacity>
        </ScrollView>
      )}

      <CustomDialog
        visible={Boolean(pendingDelete)}
        title="Delete this address?"
        message={
          pendingDelete
            ? `${pendingDelete.label} — ${pendingDelete.line1}, ${pendingDelete.postcode}`
            : ''
        }
        showCancel
        cancelLabel="No"
        confirmLabel="Yes, delete"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            dispatch(removeSavedAddress(pendingDelete.id));
            syncAddressesToFirestore(
              savedAddresses.filter(a => a.id !== pendingDelete.id),
            );
            showToast('info', 'Address Deleted', pendingDelete.label);
          }
          setPendingDelete(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  header: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  addHeaderText: {
    color: colors.background,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
  cancelLink: {
    color: colors.cream,
    fontSize: 13,
    fontFamily: fonts.bold,
    letterSpacing: 0.6,
  },
  headerTitle: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
    marginLeft: 4,
  },
  body: {flex: 1},
  scroll: {padding: 16, paddingBottom: 42},
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    color: creamTheme.text,
    fontSize: 17,
    fontFamily: fonts.bold,
    marginTop: 10,
  },
  emptySub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    fontFamily: fonts.regular,
    textAlign: 'center',
    marginTop: 4,
  },
  addrCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 16,
    marginBottom: 14,
  },
  addrCardDefault: {
    borderColor: creamTheme.gold,
    borderWidth: 1.5,
  },
  addrTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: creamTheme.goldPillBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  labelPillText: {
    color: creamTheme.goldDark,
    fontSize: 12,
    fontFamily: fonts.bold,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: creamTheme.greenBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  defaultBadgeText: {
    color: creamTheme.greenText,
    fontSize: 11.5,
    fontFamily: fonts.bold,
  },
  addrName: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
    marginBottom: 2,
  },
  addrLine: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    fontFamily: fonts.regular,
    lineHeight: 20,
  },
  addrMeta: {
    color: creamTheme.textSecondary,
    fontSize: 13,
    fontFamily: fonts.medium,
    marginTop: 4,
  },
  addrNote: {
    color: creamTheme.goldDark,
    fontSize: 12.5,
    fontFamily: fonts.medium,
    marginTop: 4,
  },
  addrActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: 'rgba(196, 154, 69, 0.35)',
  },
  actionBtnText: {
    color: creamTheme.goldDark,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
  deleteBtn: {
    backgroundColor: creamTheme.redBg,
    borderColor: 'rgba(197, 48, 48, 0.25)',
  },
  deleteBtnText: {
    color: creamTheme.redText,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
  fieldLabel: {
    color: creamTheme.text,
    fontSize: 13.5,
    fontFamily: fonts.semiBold,
    marginBottom: 6,
    marginTop: 12,
  },
  reqStar: {
    color: creamTheme.redText,
    fontFamily: fonts.bold,
  },
  inputWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: creamTheme.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    paddingHorizontal: 13,
  },
  inputMulti: {
    minHeight: 82,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.regular,
    paddingVertical: 10,
  },
  textArea: {
    textAlignVertical: 'top',
    paddingVertical: 0,
  },
  helperText: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 10,
  },
  labelChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
  },
  labelChipActive: {
    backgroundColor: colors.background,
    borderColor: colors.gold,
  },
  labelChipText: {
    color: creamTheme.textSecondary,
    fontSize: 13,
    fontFamily: fonts.semiBold,
  },
  labelChipTextActive: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {flex: 1},
  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    marginBottom: 18,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: creamTheme.goldDark,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: creamTheme.card,
  },
  checkboxChecked: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  defaultToggleText: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.medium,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  primaryBtnText: {
    color: colors.background,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
});
