import React, {useEffect, useState} from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  Bell,
  ChevronRight,
  Gift,
  Headphones,
  Heart,
  HelpCircle,
  Home,
  LogOut,
  MapPin,
  ReceiptText,
  ShieldCheck,
  User,
  X,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import {showToast} from './Toast';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../services/appConfigService';
import {auth, isFirebaseConfigured} from '../services/firebase';
import {clearSessionToken} from '../services/secureStorage';
import {signOutState} from '../store/authSlice';
import {resetCartForUser} from '../store/cartSlice';
import {clearCartState} from '../store/cartSyncState';
import {setOrders} from '../store/ordersSlice';
import {getUserInitials} from '../utils/userInitials';
import {colors, creamTheme, fonts} from '../theme/colors';

export default function AppDrawerModal({visible, onClose, navigation}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const {user, isGuest} = useSelector(state => state.auth);
  const {wishlistIds = []} = useSelector(state => state.cart);
  const unreadNotifs = useSelector(
    state => (state.notifications?.items || []).filter(n => !n.read).length,
  );
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  if (!visible) {
    return null;
  }

  const displayName = user?.fullName || (isGuest ? 'Guest' : 'Watan Member');
  const initials = getUserInitials(displayName, 'W');

  function go(route, params) {
    onClose();
    if (navigation?.navigate) {
      navigation.navigate(route, params);
    }
  }

  async function handleShareReferral() {
    onClose();
    try {
      await Share.share({
        message:
          'Order authentic Afghan & Pakistani charcoal grill from Watan Restaurant London! Use code WATAN10 for a welcome reward.',
      });
    } catch {
      // cancelled
    }
  }

  async function handleSignOut() {
    onClose();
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

  const mainItems = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Menu'),
    },
    {
      id: 'orders',
      label: 'Your Orders',
      icon: <ReceiptText size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Orders'),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      badge: unreadNotifs > 0 ? unreadNotifs : null,
      icon: <Bell size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Notifications', {initialTab: 'alerts'}),
    },
    {
      id: 'wishlist',
      label: 'Wishlist & Saved',
      badge: wishlistIds.length > 0 ? wishlistIds.length : null,
      icon: <Heart size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Notifications', {initialTab: 'wishlist'}),
    },
    {
      id: 'addresses',
      label: 'Saved Addresses',
      icon: <MapPin size={18} color={creamTheme.goldDark} />,
      onPress: () => go('SavedAddresses'),
    },
    {
      id: 'profile',
      label: 'My Profile',
      icon: <User size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Profile'),
    },
  ];

  const supportItems = [
    {
      id: 'support',
      label: 'Help & Support',
      icon: <Headphones size={18} color={creamTheme.goldDark} />,
      onPress: () => go('HelpCenter'),
    },
    {
      id: 'faq',
      label: 'FAQ',
      icon: <HelpCircle size={18} color={creamTheme.goldDark} />,
      onPress: () => go('Faq', {categoryId: 'all'}),
    },
    {
      id: 'refer',
      label: 'Refer & Earn',
      icon: <Gift size={18} color={creamTheme.goldDark} />,
      onPress: handleShareReferral,
    },
    {
      id: 'privacy',
      label: 'Privacy & Terms',
      icon: <ShieldCheck size={18} color={creamTheme.goldDark} />,
      onPress: () => go('PrivacyPolicy'),
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.drawer}>
          {/* Clean Obsidian-to-Gold Drawer Header */}
          <LinearGradient
            colors={['#120F0A', '#2B2214', '#B8892B']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={[styles.hero, {paddingTop: insets.top + 16}]}>
            <View style={styles.heroTop}>
              <TouchableOpacity
                style={[
                  styles.avatar,
                  user?.avatarColor
                    ? {backgroundColor: user.avatarColor}
                    : null,
                ]}
                onPress={() => go('EditProfile')}
                activeOpacity={0.85}>
                {user?.avatarUrl ? (
                  <Image
                    source={{uri: user.avatarUrl}}
                    style={styles.avatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.avatarText}>{initials}</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.8}>
                <X size={20} color={colors.cream} />
              </TouchableOpacity>
            </View>

            <Text style={styles.helloText}>Hello,</Text>
            <Text style={styles.nameText} numberOfLines={2}>
              {displayName}
            </Text>
          </LinearGradient>

          {/* Grouped Navigation Lists */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>MAIN NAVIGATION</Text>

            {mainItems.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.row}
                onPress={item.onPress}
                activeOpacity={0.8}>
                <View style={styles.iconBox}>{item.icon}</View>
                <Text style={styles.rowLabel}>{item.label}</Text>
                {item.badge ? (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>
                      {item.badge > 9 ? '9+' : item.badge}
                    </Text>
                  </View>
                ) : null}
                <ChevronRight size={17} color={creamTheme.textMuted} />
              </TouchableOpacity>
            ))}

            <View style={styles.divider} />
            <Text style={styles.sectionLabel}>SUPPORT &amp; LEGAL</Text>

            {supportItems.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.row}
                onPress={item.onPress}
                activeOpacity={0.8}>
                <View style={styles.iconBox}>{item.icon}</View>
                <Text style={styles.rowLabel}>{item.label}</Text>
                <ChevronRight size={17} color={creamTheme.textMuted} />
              </TouchableOpacity>
            ))}

          </ScrollView>

          {/* Pinned Sign Out + Brand Footer — ALWAYS visible without scrolling */}
          <View
            style={[
              styles.footer,
              {paddingBottom: Math.max(insets.bottom, 12)},
            ]}>
            <TouchableOpacity
              style={styles.signOutRow}
              onPress={handleSignOut}
              activeOpacity={0.8}>
              <View style={styles.signOutIconBox}>
                <LogOut size={17} color={creamTheme.redText} />
              </View>
              <Text style={styles.signOutText}>
                {isGuest
                  ? 'Sign In / Create Account'
                  : appConfig.pages?.drawer?.primaryCta || 'Sign Out'}
              </Text>
              <ChevronRight size={17} color={creamTheme.redText} />
            </TouchableOpacity>
            <Text style={styles.footerBrand}>
              {appConfig.footerNav?.drawerBrand ||
                appConfig.pages?.drawer?.headerTitle ||
                'WATAN RESTAURANT'}
            </Text>
            <Text style={styles.footerVer}>
              {appConfig.footerNav?.drawerVersion ||
                appConfig.pages?.drawer?.footerText ||
                'v1.0.0 Premium'}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 5, 0.72)',
  },
  drawer: {
    width: '80%',
    maxWidth: 320,
    backgroundColor: creamTheme.card,
    shadowColor: '#000',
    shadowOffset: {width: -6, height: 0},
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 20,
  },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: creamTheme.goldDark,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: 60,
    height: 60,
  },
  avatarText: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.extraBold,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helloText: {
    color: 'rgba(247, 245, 240, 0.85)',
    fontSize: 13.5,
    fontFamily: fonts.medium,
  },
  nameText: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
  },
  scroll: {flex: 1},
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  sectionLabel: {
    color: creamTheme.textMuted,
    fontSize: 10.5,
    fontFamily: fonts.bold,
    letterSpacing: 1.2,
    marginBottom: 6,
    marginLeft: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: 'rgba(196, 154, 69, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: 4,
  },
  countBadgeText: {
    color: colors.background,
    fontSize: 11,
    fontFamily: fonts.extraBold,
  },
  divider: {
    height: 1,
    backgroundColor: creamTheme.border,
    marginVertical: 12,
  },
  signOutRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: creamTheme.redBg,
    borderWidth: 1,
    borderColor: 'rgba(197, 48, 48, 0.22)',
    marginBottom: 10,
  },
  signOutIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(197, 48, 48, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    flex: 1,
    color: creamTheme.redText,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
    paddingTop: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  footerBrand: {
    color: creamTheme.goldDark,
    fontSize: 12,
    fontFamily: fonts.bold,
    letterSpacing: 2,
  },
  footerVer: {
    color: creamTheme.textMuted,
    fontSize: 11,
    fontFamily: fonts.medium,
    marginTop: 2,
  },
});
