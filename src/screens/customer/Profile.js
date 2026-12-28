import React, {useEffect, useMemo, useState} from 'react';
import {
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  Award,
  Bell,
  Camera,
  CheckCircle2,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  Headphones,
  Heart,
  LogOut,
  MapPin,
  ReceiptText,
  Share2,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import CustomDialog from '../../components/CustomDialog';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import {getBranchById, locations} from '../../data/locations';
import {getUserInitials} from '../../utils/userInitials';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {
  buildLiveLocationsList,
  subscribeLiveLocations,
} from '../../services/dietaryConfig';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {clearSessionToken} from '../../services/secureStorage';
import {
  addSavedAddress,
  removeSavedAddress,
  setPreferredBranch,
  signOutState,
  updateProfileFields,
} from '../../store/authSlice';
import {resetCartForUser, setSelectedBranch} from '../../store/cartSlice';
import {clearCartState} from '../../store/cartSyncState';
import {setOrders} from '../../store/ordersSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

export default function Profile({navigation}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const {user, isGuest, preferredBranchId, savedAddresses} = useSelector(
    state => state.auth,
  );
  const {wishlistIds = []} = useSelector(state => state.cart);
  const orders = useSelector(state => state.orders.orders || []);
  const branch = getBranchById(preferredBranchId);

  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  const [branchDialog, setBranchDialog] = useState(false);
  const [addressDialog, setAddressDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [pendingDeleteAddr, setPendingDeleteAddr] = useState(null);
  const [signOutDialog, setSignOutDialog] = useState(false);

  const [editName, setEditName] = useState(user?.fullName || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [newLabel, setNewLabel] = useState('');
  const [newLine1, setNewLine1] = useState('');
  const [newPostcode, setNewPostcode] = useState('');

  const [locationOverrides, setLocationOverrides] = useState({});
  const liveLocations = useMemo(
    () => buildLiveLocationsList(locations, locationOverrides),
    [locationOverrides],
  );

  useEffect(() => {
    const unsubApp = subscribeAppConfig(setAppConfig);
    const unsubLocs = subscribeLiveLocations(setLocationOverrides);
    return () => {
      unsubApp();
      unsubLocs();
    };
  }, []);

  const displayName =
    user?.fullName || (isGuest ? 'Guest Diner' : 'Watan Member');
  const initials = getUserInitials(displayName, 'W');
  const points = user?.loyaltyPoints ?? 0;

  async function handleSignOut() {
    await clearSessionToken();
    await clearCartState('guest');
    if (isFirebaseConfigured() && auth().currentUser) {
      await auth().signOut().catch(() => {});
    }
    dispatch(resetCartForUser());
    dispatch(setOrders([]));
    dispatch(signOutState());
    showToast('info', 'Signed Out', 'You have been signed out safely.');
  }

  async function handleShareReferral() {
    try {
      await Share.share({
        message: `Order authentic Afghan & Pakistani charcoal grill from Watan Restaurant London! Use my code ${appConfig.referralCode} for a special welcome reward.`,
      });
    } catch {
      // cancelled
    }
  }

  function handleSaveAddress() {
    if (!newLine1.trim() || !newPostcode.trim()) {
      showToast('error', 'Missing Fields', 'Enter street address and postcode.');
      return;
    }
    dispatch(
      addSavedAddress({
        id: `addr-${Date.now()}`,
        label: newLabel.trim() || 'Saved',
        line1: newLine1.trim(),
        postcode: newPostcode.trim().toUpperCase(),
      }),
    );
    setNewLabel('');
    setNewLine1('');
    setNewPostcode('');
    showToast('success', 'Address Saved', 'Added to your saved addresses.');
  }

  async function handleSaveProfile() {
    if (!editName.trim()) {
      showToast('error', 'Name Required', 'Please enter your full name.');
      return;
    }
    const updates = {
      fullName: editName.trim(),
      email: editEmail.trim().toLowerCase(),
    };
    dispatch(updateProfileFields(updates));
    if (isFirebaseConfigured() && user?.uid) {
      await firestore()
        .collection('users')
        .doc(user.uid)
        .set(updates, {merge: true})
        .catch(() => {});
    }
    setEditDialog(false);
    showToast('success', 'Profile Updated', 'Your details have been saved.');
  }

  return (
    <View style={styles.safe}>
      <ScrollView
        style={styles.creamBody}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Luxury Obsidian-Gold Gradient Profile Hero (matches reference layout) */}
        <LinearGradient
          colors={['#120F0A', '#2B2214', '#B8892B']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={[styles.heroCard, {paddingTop: insets.top + 18}]}>
          <View style={styles.profileRow}>
            <TouchableOpacity
              style={styles.avatarWrap}
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.85}>
              <View
                style={[
                  styles.avatar,
                  user?.avatarColor
                    ? {backgroundColor: user.avatarColor}
                    : null,
                ]}>
                {user?.avatarUrl ? (
                  <Image
                    source={{uri: user.avatarUrl}}
                    style={styles.avatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <Text
                    style={[
                      styles.avatarText,
                      user?.avatarColor && styles.avatarTextLight,
                    ]}>
                    {initials || 'W'}
                  </Text>
                )}
              </View>
              <View style={styles.cameraBadge}>
                <Camera size={11} color={colors.background} />
              </View>
            </TouchableOpacity>
            <View style={styles.flex}>
              <Text style={styles.userName}>{displayName}</Text>
              <Text style={styles.userMeta}>
                {user?.phone || user?.email || 'Watan London Diner'}
              </Text>
              <View style={styles.verifiedPill}>
                <CheckCircle2 size={11} color={colors.gold} />
                <Text style={styles.verifiedText}>
                  {isGuest ? 'Guest Account' : 'Verified Member'}
                </Text>
              </View>
            </View>
          </View>

          {/* 3-Column Glass Stats Bar */}
          <View style={styles.statsBar}>
            <View style={styles.statCol}>
              <Text style={styles.statValue}>{points}</Text>
              <Text style={styles.statLabel}>POINTS</Text>
            </View>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statCol}
              onPress={() =>
                navigation.navigate('Notifications', {initialTab: 'wishlist'})
              }>
              <Text style={styles.statValue}>{wishlistIds.length}</Text>
              <Text style={styles.statLabel}>WISHLIST</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statCol}
              onPress={() => navigation.navigate('Orders')}>
              <Text style={styles.statValue}>{orders.length}</Text>
              <Text style={styles.statLabel}>ORDERS</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.contentPad}>
          {/* Refer a Friend Card */}
          <View style={[styles.card, cardShadow]}>
            <View style={styles.referRow}>
              <View style={styles.flex}>
                <View style={styles.referTitleRow}>
                  <Users size={16} color={creamTheme.goldDark} />
                  <Text style={styles.referTitle}>Refer a Friend</Text>
                </View>
                <Text style={styles.referSub}>
                  ({appConfig.referralHeadline})
                </Text>
                <View style={styles.codeRow}>
                  <Text style={styles.codeLabel}>MY CODE:</Text>
                  <Text style={styles.codeValue}>{appConfig.referralCode}</Text>
                </View>
              </View>
              <View style={styles.referActions}>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() =>
                    showToast(
                      'success',
                      'Code Ready',
                      `Share code ${appConfig.referralCode} with friends!`,
                    )
                  }>
                  <Copy size={16} color={creamTheme.goldDark} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.shareBtn}
                  onPress={handleShareReferral}>
                  <Share2 size={16} color={colors.background} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* ACCOUNT MANAGEMENT */}
          <Text style={styles.sectionLabel}>ACCOUNT MANAGEMENT</Text>
          <View style={[styles.groupCard, cardShadow]}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('Orders')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <ReceiptText size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>My Orders</Text>
                <Text style={styles.menuSub}>View history &amp; live tracking</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() =>
                navigation.navigate('Notifications', {initialTab: 'wishlist'})
              }>
              <View style={[styles.iconBox, styles.iconGold]}>
                <Heart size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Favourites &amp; Wishlist</Text>
                <Text style={styles.menuSub}>
                  {wishlistIds.length} saved{' '}
                  {wishlistIds.length === 1 ? 'dish' : 'dishes'}
                </Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() =>
                navigation.navigate('Notifications', {initialTab: 'alerts'})
              }>
              <View style={[styles.iconBox, styles.iconGold]}>
                <Bell size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Notifications</Text>
                <Text style={styles.menuSub}>Order updates &amp; Watan offers</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => setBranchDialog(true)}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <Store size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Preferred Branch</Text>
                <Text style={styles.menuSub}>{branch.name}</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('SavedAddresses')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <MapPin size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Saved Addresses</Text>
                <Text style={styles.menuSub}>
                  {savedAddresses.length} saved{' '}
                  {savedAddresses.length === 1 ? 'address' : 'addresses'}
                </Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('EditProfile')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <Edit3 size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Edit Profile</Text>
                <Text style={styles.menuSub}>
                  Photo, name &amp; personal info
                </Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* RESOURCES & LEGAL */}
          <Text style={styles.sectionLabel}>RESOURCES &amp; LEGAL</Text>
          <View style={[styles.groupCard, cardShadow]}>
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('HelpCenter')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <Headphones size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Support Center</Text>
                <Text style={styles.menuSub}>FAQs, call &amp; WhatsApp</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('PrivacyPolicy')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <ShieldCheck size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Privacy Policy</Text>
                <Text style={styles.menuSub}>How we use your data</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => navigation.navigate('Terms')}>
              <View style={[styles.iconBox, styles.iconGold]}>
                <FileText size={17} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.menuTitle}>Terms &amp; Conditions</Text>
                <Text style={styles.menuSub}>App usage guidelines</Text>
              </View>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Sign Out Button */}
          <TouchableOpacity
            style={styles.signOutBtn}
            onPress={() => {
              if (isGuest) {
                handleSignOut();
              } else {
                setSignOutDialog(true);
              }
            }}
            activeOpacity={0.85}>
            <LogOut size={17} color={creamTheme.redText} />
            <Text style={styles.signOutText}>
              {isGuest
                ? 'Sign In / Create Account'
                : appConfig.pages?.profile?.secondaryCta || 'Sign Out Account'}
            </Text>
          </TouchableOpacity>

          <View style={styles.versionRow}>
            <Award size={12} color={creamTheme.textMuted} />
            <Text style={styles.versionText}>
              {appConfig.pages?.profile?.footerText ||
                `Watan Restaurant ${appConfig.appVersion}`}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Preferred Branch Dialog */}
      <CustomDialog
        visible={branchDialog}
        title="Preferred Branch"
        confirmLabel="Done"
        onClose={() => setBranchDialog(false)}>
        <View style={styles.dialogList}>
          {liveLocations.map(b => {
            const active = b.id === preferredBranchId;
            return (
              <TouchableOpacity
                key={b.id}
                style={[styles.dialogRow, active && styles.dialogRowActive]}
                onPress={() => {
                  dispatch(setPreferredBranch(b.id));
                  dispatch(setSelectedBranch(b.id));
                  setBranchDialog(false);
                  showToast('success', 'Branch Updated', b.name);
                }}>
                <Text style={styles.dialogRowTitle}>{b.name}</Text>
                <Text style={styles.dialogRowSub}>{b.address}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </CustomDialog>

      {/* Saved Addresses Dialog */}
      <CustomDialog
        visible={addressDialog}
        title="Saved Addresses"
        confirmLabel="Close"
        onClose={() => setAddressDialog(false)}>
        <View style={styles.dialogList}>
          {savedAddresses.map(addr => (
            <View key={addr.id} style={styles.addrRow}>
              <View style={styles.flex}>
                <Text style={styles.dialogRowTitle}>{addr.label}</Text>
                <Text style={styles.dialogRowSub}>
                  {addr.line1}, {addr.postcode}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPendingDeleteAddr(addr)}>
                <Trash2 size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
          <TextInput
            value={newLabel}
            onChangeText={setNewLabel}
            placeholder="Label (e.g. Home, Office)"
            placeholderTextColor={creamTheme.textMuted}
            style={styles.dialogInput}
          />
          <TextInput
            value={newLine1}
            onChangeText={setNewLine1}
            placeholder="Street address"
            placeholderTextColor={creamTheme.textMuted}
            style={styles.dialogInput}
          />
          <TextInput
            value={newPostcode}
            onChangeText={setNewPostcode}
            placeholder="UK Postcode"
            placeholderTextColor={creamTheme.textMuted}
            autoCapitalize="characters"
            style={styles.dialogInput}
          />
          <TouchableOpacity onPress={handleSaveAddress}>
            <GradientBox style={styles.addAddrBtn}>
              <Text style={styles.addAddrText}>Add Address</Text>
            </GradientBox>
          </TouchableOpacity>
        </View>
      </CustomDialog>

      {/* Edit Profile Dialog */}
      <CustomDialog
        visible={editDialog}
        title="Edit Profile"
        showCancel
        confirmLabel="Save"
        onClose={() => setEditDialog(false)}
        onConfirm={handleSaveProfile}>
        <View style={styles.dialogList}>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            placeholder="Full Name"
            placeholderTextColor={creamTheme.textMuted}
            style={styles.dialogInput}
          />
          <TextInput
            value={editEmail}
            onChangeText={setEditEmail}
            placeholder="Email Address"
            placeholderTextColor={creamTheme.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.dialogInput}
          />
        </View>
      </CustomDialog>

      <CustomDialog
        visible={Boolean(pendingDeleteAddr)}
        title="Delete this address?"
        message={
          pendingDeleteAddr
            ? `${pendingDeleteAddr.label} — ${pendingDeleteAddr.line1}, ${pendingDeleteAddr.postcode}`
            : ''
        }
        showCancel
        cancelLabel="No"
        confirmLabel="Yes, delete"
        onClose={() => setPendingDeleteAddr(null)}
        onConfirm={() => {
          if (pendingDeleteAddr) {
            dispatch(removeSavedAddress(pendingDeleteAddr.id));
            showToast('info', 'Address Deleted', pendingDeleteAddr.label);
          }
          setPendingDeleteAddr(null);
        }}
      />

      <CustomDialog
        visible={signOutDialog}
        title="Sign out of your account?"
        message="You will need to verify your mobile number again to place an order."
        showCancel
        cancelLabel="No"
        confirmLabel="Yes, sign out"
        onClose={() => setSignOutDialog(false)}
        onConfirm={() => {
          setSignOutDialog(false);
          handleSignOut();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  flex: {flex: 1},
  creamBody: {flex: 1, backgroundColor: creamTheme.bg},
  scroll: {paddingBottom: 112},
  heroCard: {
    paddingHorizontal: 18,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: creamTheme.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.gold,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 66,
    height: 66,
  },
  avatarText: {
    color: colors.background,
    fontSize: 22,
    fontFamily: fonts.extraBold,
  },
  avatarTextLight: {
    color: colors.cream,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1F180E',
  },
  userName: {
    color: colors.cream,
    fontSize: 21,
    fontFamily: fonts.bold,
  },
  userMeta: {
    color: 'rgba(247, 245, 240, 0.85)',
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  verifiedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 6,
  },
  verifiedText: {
    color: colors.cream,
    fontSize: 12,
    fontFamily: fonts.semiBold,
  },
  statsBar: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(14, 13, 11, 0.34)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.35)',
    paddingVertical: 13,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(247, 245, 240, 0.25)',
  },
  statValue: {
    color: colors.cream,
    fontSize: 20,
    fontFamily: fonts.bold,
  },
  statLabel: {
    color: 'rgba(247, 245, 240, 0.82)',
    fontSize: 11,
    fontFamily: fonts.semiBold,
    letterSpacing: 0.7,
    marginTop: 2,
  },
  contentPad: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 15,
    marginBottom: 16,
  },
  referRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  referTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  referTitle: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  referSub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  codeLabel: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.semiBold,
    letterSpacing: 0.5,
  },
  codeValue: {
    color: creamTheme.goldDark,
    fontSize: 15,
    fontFamily: fonts.extraBold,
    letterSpacing: 1,
  },
  referActions: {
    flexDirection: 'row',
    gap: 8,
  },
  copyBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    color: creamTheme.goldDark,
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 1.2,
    marginLeft: 4,
    marginBottom: 8,
  },
  groupCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: creamTheme.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 18,
  },
  menuRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAmber: {backgroundColor: '#FEF3C7'},
  iconRose: {backgroundColor: '#FFE4E6'},
  iconGold: {backgroundColor: '#FAF3E3'},
  iconBlue: {backgroundColor: '#DBEAFE'},
  iconTeal: {backgroundColor: '#CCFBF1'},
  iconPurple: {backgroundColor: '#EDE9FE'},
  iconGreen: {backgroundColor: '#DCFCE7'},
  iconSlate: {backgroundColor: '#F1F5F9'},
  menuTitle: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.semiBold,
  },
  menuSub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: creamTheme.border,
    marginLeft: 50,
  },
  signOutBtn: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(197, 48, 48, 0.28)',
    backgroundColor: creamTheme.redBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  signOutText: {
    color: creamTheme.redText,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 14,
  },
  versionText: {
    color: creamTheme.textMuted,
    fontSize: 11.5,
    fontFamily: fonts.medium,
  },
  dialogList: {
    gap: 8,
    marginBottom: 10,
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
    fontSize: 12,
    marginTop: 2,
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 12,
    padding: 12,
  },
  dialogInput: {
    minHeight: 44,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: creamTheme.text,
    fontSize: 13.5,
    fontFamily: fonts.regular,
  },
  addAddrBtn: {
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddrText: {
    color: colors.background,
    fontFamily: fonts.bold,
  },
});
