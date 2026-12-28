import React, {useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCheck,
  Heart,
  Info,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import {showToast} from '../../components/Toast';
import {formatPence, getMenuForBranch} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  DEFAULT_NOTIFICATIONS,
  subscribeAppConfig,
  subscribeNotifications,
} from '../../services/appConfigService';
import {toggleWishlist} from '../../store/cartSlice';
import {
  clearAllNotifications,
  markAllNotificationsRead,
} from '../../store/notificationsSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

function timeAgo(iso) {
  if (!iso) {
    return 'Just now';
  }
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 60000) {
    return 'Just now';
  }
  const mins = Math.floor(diff / 60000);
  if (mins < 60) {
    return `${mins}m ago`;
  }
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    return `${hrs}h ago`;
  }
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationsScreen({navigation, route}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const initialTab =
    route?.params?.initialTab === 'wishlist' ? 'wishlist' : 'alerts';
  const [tab, setTab] = useState(initialTab);
  const [remoteNotifications, setRemoteNotifications] = useState(
    DEFAULT_NOTIFICATIONS,
  );
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const user = useSelector(state => state.auth.user);
  const localNotifications = useSelector(
    state => state.notifications?.items || [],
  );
  const {wishlistIds = [], selectedBranchId} = useSelector(state => state.cart);

  useEffect(() => {
    if (route?.params?.initialTab) {
      setTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  useEffect(() => {
    dispatch(markAllNotificationsRead());
  }, [dispatch]);

  useEffect(() => {
    return subscribeNotifications(user?.uid, setRemoteNotifications);
  }, [user?.uid]);

  const notifications = useMemo(() => {
    const seen = new Set();
    const merged = [...localNotifications, ...remoteNotifications].filter(n => {
      if (!n?.id || seen.has(n.id)) {
        return false;
      }
      seen.add(n.id);
      return true;
    });
    return merged.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );
  }, [localNotifications, remoteNotifications]);

  const wishlistItems = useMemo(() => {
    const branchMenu = getMenuForBranch(selectedBranchId);
    return branchMenu.filter(item => wishlistIds.includes(item.id));
  }, [selectedBranchId, wishlistIds]);

  return (
    <View style={styles.safe}>
      {/* Clean back header */}
      <View style={[styles.header, {paddingTop: insets.top + 8}]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}>
          <ArrowLeft size={20} color={creamTheme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {tab === 'wishlist'
            ? 'Wishlist & Saved'
            : appConfig.pages?.notifications?.headerTitle || 'Notifications'}
        </Text>
        {tab === 'alerts' && localNotifications.length > 0 ? (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => {
              dispatch(clearAllNotifications());
              showToast('info', 'Cleared', 'Notification history cleared.', {
                skipInbox: true,
              });
            }}
            activeOpacity={0.8}>
            <CheckCheck size={18} color={creamTheme.goldDark} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrap}>
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, tab === 'alerts' && styles.tabActive]}
            onPress={() => setTab('alerts')}
            activeOpacity={0.85}>
            <Bell
              size={14}
              color={tab === 'alerts' ? colors.gold : creamTheme.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                tab === 'alerts' && styles.tabTextActive,
              ]}>
              Notifications ({notifications.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, tab === 'wishlist' && styles.tabActive]}
            onPress={() => setTab('wishlist')}
            activeOpacity={0.85}>
            <Heart
              size={14}
              color={
                tab === 'wishlist' ? colors.gold : creamTheme.textSecondary
              }
            />
            <Text
              style={[
                styles.tabText,
                tab === 'wishlist' && styles.tabTextActive,
              ]}>
              Wishlist ({wishlistItems.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {tab === 'alerts' ? (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Bell size={28} color={creamTheme.goldDark} />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySub}>
                Order updates, logins, profile edits, and exclusive Watan offers
                will appear here automatically.
              </Text>
            </View>
          }
          renderItem={({item}) => {
            const isOffer = item.type === 'offer';
            const isAlert = item.type === 'alert';
            return (
              <View
                style={[
                  styles.notifCard,
                  cardShadow,
                  !item.read && styles.notifUnread,
                ]}>
                <View
                  style={[
                    styles.notifIcon,
                    isOffer
                      ? styles.notifIconGold
                      : isAlert
                        ? styles.notifIconRed
                        : styles.notifIconSlate,
                  ]}>
                  {isOffer ? (
                    <Sparkles size={16} color={creamTheme.goldDark} />
                  ) : isAlert ? (
                    <AlertCircle size={16} color={creamTheme.redText} />
                  ) : (
                    <Info size={16} color={creamTheme.textSecondary} />
                  )}
                </View>
                <View style={styles.flex}>
                  <View style={styles.notifTopRow}>
                    <Text style={styles.notifTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.notifTime}>
                      {timeAgo(item.createdAt)}
                    </Text>
                  </View>
                  <Text style={styles.notifBody}>{item.body}</Text>
                </View>
              </View>
            );
          }}
        />
      ) : (
        <FlatList
          data={wishlistItems}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Heart size={28} color={creamTheme.goldDark} />
              <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
              <Text style={styles.emptySub}>
                Tap the heart icon on any dish in the menu to save your
                favourites here.
              </Text>
              <TouchableOpacity
                style={styles.browseBtn}
                onPress={() => navigation.navigate('CustomerTabs')}>
                <Text style={styles.browseBtnText}>Explore Menu</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({item}) => (
            <View style={[styles.wishCard, cardShadow]}>
              <Image
                source={{uri: item.image}}
                style={styles.wishImg}
                resizeMode="cover"
              />
              <View style={styles.flex}>
                <Text style={styles.wishTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.wishCat} numberOfLines={1}>
                  {item.category}
                </Text>
                <Text style={styles.wishPrice}>
                  {formatPence(item.pricePence)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.removeWishBtn}
                onPress={() => {
                  dispatch(toggleWishlist(item.id));
                  showToast('info', 'Removed', `${item.name} removed.`);
                }}>
                <Trash2 size={16} color={creamTheme.redText} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  flex: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: creamTheme.card,
    borderBottomWidth: 1,
    borderBottomColor: creamTheme.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  headerSpacer: {width: 38},
  tabsWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: creamTheme.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabActive: {
    backgroundColor: colors.background,
  },
  tabText: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.semiBold,
  },
  tabTextActive: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 14,
    marginBottom: 10,
  },
  notifUnread: {
    borderColor: 'rgba(196, 154, 69, 0.48)',
    borderLeftWidth: 3,
    borderLeftColor: creamTheme.gold,
  },
  notifIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifIconGold: {backgroundColor: creamTheme.goldPillBg},
  notifIconRed: {backgroundColor: creamTheme.redBg},
  notifIconSlate: {backgroundColor: '#F1F5F9'},
  notifTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifTitle: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  notifTime: {
    color: creamTheme.textMuted,
    fontSize: 10.5,
    fontFamily: fonts.medium,
  },
  notifBody: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    lineHeight: 18,
    marginTop: 4,
  },
  wishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 12,
    marginBottom: 10,
  },
  wishImg: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: creamTheme.cardAlt,
  },
  wishTitle: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  wishCat: {
    color: creamTheme.textMuted,
    fontSize: 11.5,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  wishPrice: {
    color: creamTheme.goldDark,
    fontSize: 13.5,
    fontFamily: fonts.bold,
    marginTop: 3,
  },
  removeWishBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: creamTheme.redBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 28,
  },
  emptyTitle: {
    color: creamTheme.text,
    fontSize: 17,
    fontFamily: fonts.bold,
    marginTop: 12,
  },
  emptySub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    fontFamily: fonts.regular,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
  browseBtn: {
    marginTop: 16,
    backgroundColor: colors.background,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  browseBtnText: {
    color: colors.gold,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
});
