import React, {useState} from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Bell, Heart, MapPin, Menu, ShoppingCart} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import AppDrawerModal from './AppDrawerModal';
import {getBranchById} from '../data/locations';
import {getUserInitials} from '../utils/userInitials';
import {colors, creamTheme, fonts} from '../theme/colors';

export default function AppTopBar({
  navigation,
  onCartPress,
  onWishlistPress,
  showWishlist = true,
  showCart = true,
  wishlistActive = false,
  subtitleOverride,
  dark = false,
}) {
  const insets = useSafeAreaInsets();
  const {user, isGuest} = useSelector(state => state.auth);
  const {items = [], wishlistIds = [], selectedBranchId} = useSelector(
    state => state.cart,
  );
  const unreadCount = useSelector(
    state => (state.notifications?.items || []).filter(n => !n.read).length,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const branch = getBranchById(selectedBranchId);

  const rawName = user?.fullName || (isGuest ? 'Guest' : 'Diner');
  const initial = getUserInitials(rawName, 'W');
  const cartCount = items.reduce((sum, i) => sum + (i.quantity || 1), 0);

  const textMain = dark ? colors.cream : creamTheme.text;
  const textSub = dark ? colors.textMuted : creamTheme.textMuted;
  const iconColor = dark ? colors.gold : creamTheme.text;
  const btnBg = dark ? colors.surface : creamTheme.bg;
  const btnBorder = dark ? colors.border : creamTheme.border;

  return (
    <View
      style={[
        styles.bar,
        dark ? styles.barDark : styles.barLight,
        {paddingTop: insets.top + 8},
      ]}>
      <TouchableOpacity
        style={styles.leftRow}
        activeOpacity={0.8}
        onPress={() => navigation?.navigate?.('Profile')}>
        <View
          style={[
            styles.avatar,
            dark && styles.avatarDark,
            user?.avatarColor ? {backgroundColor: user.avatarColor} : null,
          ]}>
          {user?.avatarUrl ? (
            <Image
              source={{uri: user.avatarUrl}}
              style={styles.avatarImg}
              resizeMode="cover"
            />
          ) : (
            <Text style={[styles.avatarText, dark && styles.avatarTextDark]}>
              {initial}
            </Text>
          )}
        </View>
        <View style={styles.greetingWrap}>
          <Text style={[styles.helloLabel, {color: textSub}]}>Hello,</Text>
          <Text style={[styles.nameText, {color: textMain}]} numberOfLines={1}>
            {rawName}
          </Text>
          {subtitleOverride !== null ? (
            <View style={styles.branchRow}>
              <MapPin size={10} color={creamTheme.goldDark} />
              <Text
                style={[styles.branchText, dark && styles.branchTextDark]}
                numberOfLines={1}>
                {subtitleOverride || branch.name}
              </Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.iconBtn,
            {backgroundColor: btnBg, borderColor: btnBorder},
          ]}
          onPress={() =>
            navigation?.navigate?.('Notifications', {initialTab: 'alerts'})
          }
          activeOpacity={0.8}>
          <Bell size={18} color={iconColor} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {showWishlist ? (
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {backgroundColor: btnBg, borderColor: btnBorder},
              wishlistActive && styles.iconBtnActive,
            ]}
            onPress={() => {
              if (onWishlistPress) {
                onWishlistPress();
              } else {
                navigation?.navigate?.('Notifications', {
                  initialTab: 'wishlist',
                });
              }
            }}
            activeOpacity={0.8}>
            <Heart
              size={18}
              color={wishlistActive ? colors.background : iconColor}
              fill={wishlistActive ? colors.background : 'transparent'}
            />
            {wishlistIds.length > 0 && !wishlistActive ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {wishlistIds.length > 9 ? '9+' : wishlistIds.length}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        {showCart ? (
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {backgroundColor: btnBg, borderColor: btnBorder},
            ]}
            onPress={onCartPress}
            activeOpacity={0.8}>
            <ShoppingCart size={18} color={iconColor} />
            {cartCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {cartCount > 9 ? '9+' : cartCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={[
            styles.iconBtn,
            {backgroundColor: btnBg, borderColor: btnBorder},
          ]}
          onPress={() => setDrawerOpen(true)}
          activeOpacity={0.8}>
          <Menu size={18} color={iconColor} />
        </TouchableOpacity>
      </View>

      <AppDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  barLight: {
    backgroundColor: creamTheme.card,
    borderBottomColor: creamTheme.border,
  },
  barDark: {
    backgroundColor: colors.background,
    borderBottomColor: 'rgba(212, 178, 117, 0.18)',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: creamTheme.goldDark,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  avatarImg: {
    width: 40,
    height: 40,
  },
  avatarDark: {
    backgroundColor: colors.gold,
  },
  avatarText: {
    color: creamTheme.card,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  avatarTextDark: {
    color: colors.background,
  },
  greetingWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  helloLabel: {
    fontSize: 10.5,
    fontFamily: fonts.regular,
    lineHeight: 13,
  },
  nameText: {
    fontSize: 15,
    fontFamily: fonts.bold,
    lineHeight: 19,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  branchText: {
    color: creamTheme.goldDark,
    fontSize: 10.5,
    fontFamily: fonts.semiBold,
  },
  branchTextDark: {
    color: colors.gold,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  iconBtnActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#C49A45',
    borderWidth: 1.5,
    borderColor: creamTheme.card,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 4,
  },
  badgeText: {
    color: colors.background,
    fontSize: 10,
    fontFamily: fonts.extraBold,
  },
});
