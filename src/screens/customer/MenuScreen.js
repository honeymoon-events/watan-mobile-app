import React, {useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  ArrowRight,
  Bell,
  Bike,
  Heart,
  MapPin,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import AppDrawerModal from '../../components/AppDrawerModal';
import CustomDialog from '../../components/CustomDialog';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import {getBranchById, locations} from '../../data/locations';
import {formatPence, getMenuForBranch, MENU_CATEGORIES} from '../../data/menuData';
import {getUserInitials} from '../../utils/userInitials';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {
  applyAdminLocationOverrides,
  applyAdminMenuOverrides,
  buildLiveLocationsList,
  DEFAULT_DIETARY_FILTERS,
  matchesDietaryFilter,
  subscribeAdminDietaryAndMenu,
  subscribeLiveLocations,
} from '../../services/dietaryConfig';
import {requestAuthScreen} from '../../store/authSlice';
import {
  addToCart,
  setOrderType,
  toggleWishlist,
  updateQuantity,
} from '../../store/cartSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';
import CartModal from '../modals/CartModal';
import ItemCustomisationModal from '../modals/ItemCustomisationModal';

function renderDietaryIcon(id) {
  switch (id) {
    case 'veg':
      return <Text style={styles.filterEmoji}>🌱</Text>;
    case 'dairyFree':
      return <Text style={styles.filterEmoji}>🥛</Text>;
    case 'nutFree':
      return <Text style={styles.filterEmoji}>🥜</Text>;
    case 'glutenFree':
      return <Text style={styles.filterEmoji}>🌾</Text>;
    case 'hot':
      return <Text style={styles.filterEmoji}>🌶️</Text>;
    case 'mild':
      return <Text style={styles.filterEmoji}>✨</Text>;
    case 'halal':
      return <Text style={styles.filterEmoji}>✓</Text>;
    case 'featured':
    default:
      return <Text style={styles.filterEmoji}>⭐</Text>;
  }
}

export default function MenuScreen({navigation, route}) {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const {
    items: cartItems,
    wishlistIds = [],
    selectedBranchId,
    orderType,
  } = useSelector(state => state.cart);
  const {isAuthenticated, user, isGuest} = useSelector(state => state.auth);
  const unreadNotifCount = useSelector(
    state => (state.notifications?.items || []).filter(n => !n.read).length,
  );
  const displayName = user?.fullName || (isGuest ? 'Guest' : 'Watan Member');
  const userInitial = getUserInitials(displayName, 'W');
  const [locationOverrides, setLocationOverrides] = useState({});
  const liveLocations = useMemo(
    () => buildLiveLocationsList(locations, locationOverrides),
    [locationOverrides],
  );
  const branch = useMemo(() => {
    const activeMatch = liveLocations.find(b => b.id === selectedBranchId);
    return (
      activeMatch ||
      liveLocations[0] ||
      applyAdminLocationOverrides(
        getBranchById(selectedBranchId),
        locationOverrides,
      )
    );
  }, [liveLocations, selectedBranchId, locationOverrides]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [dietaryFilters, setDietaryFilters] = useState(DEFAULT_DIETARY_FILTERS);
  const [activeDietaryIds, setActiveDietaryIds] = useState([]);
  const [menuOverrides, setMenuOverrides] = useState({});
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [customiseItem, setCustomiseItem] = useState(null);
  const [cartVisible, setCartVisible] = useState(false);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);

  useEffect(() => {
    if (route?.params?.openCart) {
      setCartVisible(true);
    }
  }, [route?.params?.openCart]);

  useEffect(() => {
    const unsubMenu = subscribeAdminDietaryAndMenu(
      setDietaryFilters,
      setMenuOverrides,
    );
    const unsubLocs = subscribeLiveLocations(setLocationOverrides);
    const unsubApp = subscribeAppConfig(setAppConfig);
    return () => {
      unsubMenu();
      unsubLocs();
      unsubApp();
    };
  }, []);

  const branchMenu = useMemo(
    () =>
      applyAdminMenuOverrides(
        getMenuForBranch(selectedBranchId),
        menuOverrides,
      ),
    [selectedBranchId, menuOverrides],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchMenu.filter(m => {
      if (selectedCategory !== 'All' && m.category !== selectedCategory) {
        return false;
      }
      for (const filterId of activeDietaryIds) {
        const cfg = dietaryFilters.find(f => f.id === filterId);
        if (cfg && !matchesDietaryFilter(m, cfg)) {
          return false;
        }
      }
      if (wishlistOnly && !wishlistIds.includes(m.id)) {
        return false;
      }
      if (q) {
        const hay = `${m.name} ${m.description} ${m.category}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    branchMenu,
    selectedCategory,
    searchQuery,
    activeDietaryIds,
    dietaryFilters,
    wishlistOnly,
    wishlistIds,
  ]);

  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalPence = cartItems.reduce(
    (sum, i) => sum + i.unitPricePence * i.quantity,
    0,
  );

  function getItemQuantityInCart(menuItemId) {
    return cartItems
      .filter(i => i.menuItemId === menuItemId)
      .reduce((sum, i) => sum + i.quantity, 0);
  }

  function handleQuickAdd(item) {
    if (item.modifierGroups && item.modifierGroups.length > 0) {
      setCustomiseItem(item);
      return;
    }
    if (!isAuthenticated) {
      setAuthPromptVisible(true);
      return;
    }
    dispatch(
      addToCart({
        menuItemId: item.id,
        name: item.name,
        unitPricePence: item.pricePence,
        quantity: 1,
        image: item.image,
      }),
    );
  }

  function handleStepItem(item, delta) {
    if (item.modifierGroups && item.modifierGroups.length > 0 && delta > 0) {
      setCustomiseItem(item);
      return;
    }
    const existing = cartItems.find(i => i.menuItemId === item.id);
    if (existing) {
      dispatch(updateQuantity({cartItemId: existing.cartItemId, delta}));
    } else if (delta > 0) {
      handleQuickAdd(item);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Clean, Airy Restaurant Header — Avatar + Greeting + Notifications/Wishlist/Cart (No Repeated Logo) */}
      <View style={styles.header}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.brandLeft}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Profile')}>
            <View
              style={[
                styles.userAvatar,
                user?.avatarColor ? {backgroundColor: user.avatarColor} : null,
              ]}>
              {user?.avatarUrl ? (
                <Image
                  source={{uri: user.avatarUrl}}
                  style={styles.userAvatarImg}
                  resizeMode="cover"
                />
              ) : (
                <Text
                  style={[
                    styles.userAvatarText,
                    user?.avatarColor && styles.userAvatarTextLight,
                  ]}>
                  {userInitial}
                </Text>
              )}
            </View>
            <View style={styles.greetingCol}>
              <Text style={styles.helloLabel} numberOfLines={1}>
                Hello, {displayName}
              </Text>
              <View style={styles.branchTagRow}>
                <MapPin size={11} color={colors.gold} />
                <Text style={styles.branchTag} numberOfLines={1}>
                  {branch.name}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() =>
                navigation.navigate('Notifications', {initialTab: 'alerts'})
              }
              activeOpacity={0.8}>
              <Bell size={17} color={colors.gold} />
              {unreadNotifCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.headerIconBtn,
                wishlistOnly && styles.headerIconBtnActive,
              ]}
              onPress={() => {
                if (!wishlistOnly && wishlistIds.length === 0) {
                  navigation.navigate('Notifications', {
                    initialTab: 'wishlist',
                  });
                  return;
                }
                setWishlistOnly(w => !w);
              }}
              activeOpacity={0.8}>
              <Heart
                size={17}
                color={wishlistOnly ? colors.background : colors.gold}
                fill={wishlistOnly ? colors.background : 'transparent'}
              />
              {wishlistIds.length > 0 && !wishlistOnly ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {wishlistIds.length > 9 ? '9+' : wishlistIds.length}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => {
                if (totalCount > 0) {
                  setCartVisible(true);
                } else {
                  showToast(
                    'info',
                    'Basket is empty',
                    'Tap + Add on any dish to start your order.',
                  );
                }
              }}
              activeOpacity={0.8}>
              <ShoppingCart size={17} color={colors.gold} />
              {totalCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {totalCount > 9 ? '9+' : totalCount}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => setDrawerOpen(true)}
              activeOpacity={0.8}>
              <Menu size={18} color={colors.gold} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Single Clean Search Pill with Integrated Filter */}
        <View style={styles.searchPill}>
          <Search size={17} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              appConfig.pages?.menu?.headerSubtitle ||
              'Search kebabs, karahi, biryani...'
            }
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          <TouchableOpacity
            style={[
              styles.inlineFilterBtn,
              activeDietaryIds.length > 0 && styles.inlineFilterBtnActive,
            ]}
            onPress={() => setShowFilters(s => !s)}
            activeOpacity={0.8}>
            <SlidersHorizontal
              size={15}
              color={
                activeDietaryIds.length > 0 ? colors.background : colors.gold
              }
            />
          </TouchableOpacity>
        </View>

        {/* Collection vs Delivery Toggle */}
        <View style={styles.orderToggle}>
          <TouchableOpacity
            style={[
              styles.orderTab,
              orderType === 'collection' && styles.orderTabActive,
            ]}
            onPress={() => dispatch(setOrderType('collection'))}>
            <ShoppingBag
              size={13}
              color={
                orderType === 'collection'
                  ? colors.background
                  : colors.textSecondary
              }
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.orderTabText,
                orderType === 'collection' && styles.orderTabTextActive,
              ]}>
              Collection (~{branch.collectionMins}m)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.orderTab,
              orderType === 'delivery' && styles.orderTabActive,
            ]}
            onPress={() => dispatch(setOrderType('delivery'))}>
            <Bike
              size={13}
              color={
                orderType === 'delivery'
                  ? colors.background
                  : colors.textSecondary
              }
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.orderTabText,
                orderType === 'delivery' && styles.orderTabTextActive,
              ]}>
              Delivery (~{branch.deliveryMins}m · Free £40+)
            </Text>
          </TouchableOpacity>
        </View>

        {showFilters ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipRow}>
            {dietaryFilters.map(filter => {
              const active = activeDietaryIds.includes(filter.id);
              return (
                <TouchableOpacity
                  key={filter.id}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() =>
                    setActiveDietaryIds(prev =>
                      prev.includes(filter.id)
                        ? prev.filter(id => id !== filter.id)
                        : [...prev, filter.id],
                    )
                  }>
                  {renderDietaryIcon(filter.id)}
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}>
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* Warm Cream Menu Body */}
      <FlatList
        style={styles.creamBody}
        data={filteredItems}
        keyExtractor={item => item.id}
        removeClippedSubviews={false}
        contentContainerStyle={[
          styles.listContent,
          totalCount > 0 && styles.listWithBasket,
        ]}
        ListHeaderComponent={
          <View>
            <GradientBox style={styles.promoStrip}>
              <Text style={styles.promoTitle}>
                {appConfig.promoBannerTitle}
              </Text>
              <Text style={styles.promoSub}>
                {appConfig.promoBannerSub}
              </Text>
            </GradientBox>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}>
              {MENU_CATEGORIES.map(cat => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catPill, active && styles.catPillActive]}
                    onPress={() => setSelectedCategory(cat)}>
                    <Text
                      style={[
                        styles.catText,
                        active && styles.catTextActive,
                      ]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.countLabel}>
              {wishlistOnly
                ? `Saved Wishlist · ${filteredItems.length} ${filteredItems.length === 1 ? 'dish' : 'dishes'}`
                : `Showing ${filteredItems.length} dishes`}
            </Text>
          </View>
        }
        renderItem={({item}) => {
          const qty = getItemQuantityInCart(item.id);
          const isSaved = wishlistIds.includes(item.id);
          return (
            <TouchableOpacity
              style={[styles.dishCard, cardShadow]}
              onPress={() => setCustomiseItem(item)}
              activeOpacity={0.9}>
              <View style={styles.dishImgWrap}>
                <Image
                  source={{uri: item.image}}
                  style={styles.dishImg}
                  resizeMode="cover"
                  fadeDuration={0}
                />
                <TouchableOpacity
                  style={styles.wishBtn}
                  onPress={() => dispatch(toggleWishlist(item.id))}
                  activeOpacity={0.85}>
                  <Heart
                    size={14}
                    color={isSaved ? colors.gold : colors.cream}
                    fill={isSaved ? colors.gold : 'transparent'}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.dishBody}>
                <Text style={styles.dishTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.dishDesc} numberOfLines={2}>
                  {item.description}
                </Text>

                {/* Symbol-only vibrant circular dietary badges (tap any symbol for meaning) */}
                <View style={styles.dietPillRow}>
                  <TouchableOpacity
                    style={[styles.dietSymbolCircle, styles.dietPillHalal]}
                    onPress={() =>
                      showToast('info', '✓ 100% Halal', 'Certified Halal meat', {
                        skipInbox: true,
                        duration: 1500,
                      })
                    }>
                    <Text style={[styles.dietSymbolText, styles.dietTextHalal]}>
                      ✓
                    </Text>
                  </TouchableOpacity>
                  {item.isVeg ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillVeg]}
                      onPress={() =>
                        showToast(
                          'info',
                          '🌱 Vegetarian',
                          'Suitable for vegetarians',
                          {skipInbox: true, duration: 1500},
                        )
                      }>
                      <Text style={styles.dietEmoji}>🌱</Text>
                    </TouchableOpacity>
                  ) : null}
                  {item.isHot ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillHot]}
                      onPress={() =>
                        showToast('info', '🌶️ Hot & Spicy', 'Bold spiced dish', {
                          skipInbox: true,
                          duration: 1500,
                        })
                      }>
                      <Text style={styles.dietEmoji}>🌶️</Text>
                    </TouchableOpacity>
                  ) : null}
                  {item.isFeatured ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillGold]}
                      onPress={() =>
                        showToast('info', '⭐ Best Seller', 'Customer favourite', {
                          skipInbox: true,
                          duration: 1500,
                        })
                      }>
                      <Text style={styles.dietEmoji}>⭐</Text>
                    </TouchableOpacity>
                  ) : null}
                  {Array.isArray(item.allergens) &&
                  !item.allergens.includes('Dairy') &&
                  !item.isDairy ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillBlue]}
                      onPress={() =>
                        showToast('info', '🥛 Dairy-Free', 'Contains no dairy', {
                          skipInbox: true,
                          duration: 1500,
                        })
                      }>
                      <Text style={styles.dietEmoji}>🥛</Text>
                    </TouchableOpacity>
                  ) : null}
                  {Array.isArray(item.allergens) &&
                  !item.allergens.includes('Nuts') &&
                  !item.hasNuts ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillAmber]}
                      onPress={() =>
                        showToast('info', '🥜 Nut-Free', 'Contains no nuts', {
                          skipInbox: true,
                          duration: 1500,
                        })
                      }>
                      <Text style={styles.dietEmoji}>🥜</Text>
                    </TouchableOpacity>
                  ) : null}
                  {Array.isArray(item.allergens) &&
                  !item.allergens.includes('Gluten') ? (
                    <TouchableOpacity
                      style={[styles.dietSymbolCircle, styles.dietPillSlate]}
                      onPress={() =>
                        showToast(
                          'info',
                          '🌾 Gluten-Free',
                          'Contains no gluten',
                          {skipInbox: true, duration: 1500},
                        )
                      }>
                      <Text style={styles.dietEmoji}>🌾</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View style={styles.dishFooter}>
                  <Text style={styles.dishPrice}>
                    {item.modifierGroups ? 'From ' : ''}
                    {formatPence(item.pricePence)}
                  </Text>

                  {qty === 0 ? (
                    <TouchableOpacity
                      style={styles.addSmallBtn}
                      onPress={() => handleQuickAdd(item)}>
                      <Plus size={14} color={colors.cream} />
                      <Text style={styles.addSmallText}>Add</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.qtyStepper}>
                      <TouchableOpacity
                        style={styles.qtyStepBtn}
                        onPress={() => handleStepItem(item, -1)}>
                        <Minus size={13} color={creamTheme.text} />
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{qty}</Text>
                      <TouchableOpacity
                        style={styles.qtyStepBtn}
                        onPress={() => handleStepItem(item, 1)}>
                        <Plus size={13} color={creamTheme.text} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Sticky Gold Basket Bar */}
      {totalCount > 0 ? (
        <TouchableOpacity
          style={[
            styles.basketBarWrap,
            {bottom: 84 + Math.max(insets.bottom, 8)},
          ]}
          onPress={() => setCartVisible(true)}
          activeOpacity={0.92}>
          <GradientBox style={styles.basketBar}>
            <View style={styles.basketLeft}>
              <ShoppingBag size={18} color={colors.background} />
              <Text style={styles.basketText}>
                {totalCount} {totalCount === 1 ? 'item' : 'items'} ·{' '}
                {formatPence(totalPence)}
              </Text>
            </View>
            <View style={styles.basketRight}>
              <Text style={styles.basketAction}>View Basket</Text>
              <ArrowRight size={17} color={colors.background} />
            </View>
          </GradientBox>
        </TouchableOpacity>
      ) : null}

      <ItemCustomisationModal
        visible={Boolean(customiseItem)}
        item={customiseItem}
        onClose={() => setCustomiseItem(null)}
        onAddToBasket={payload => {
          setCustomiseItem(null);
          if (!isAuthenticated) {
            setAuthPromptVisible(true);
            return;
          }
          dispatch(addToCart(payload));
          showToast('success', 'Added to Basket', `${payload.name} added.`);
        }}
      />

      <CartModal
        visible={cartVisible}
        onClose={() => setCartVisible(false)}
        onCheckout={() => {
          setCartVisible(false);
          if (!isAuthenticated) {
            setAuthPromptVisible(true);
            return;
          }
          navigation.navigate('CheckoutFlow', {screen: 'Checkout'});
        }}
      />

      <AppDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navigation={navigation}
      />

      <CustomDialog
        visible={authPromptVisible}
        title="Create Account to Order"
        message="You can browse the full menu as a guest. Please create an account or sign in to add items to your basket and checkout."
        showCancel
        cancelLabel="Keep Browsing"
        confirmLabel="Create Account"
        onClose={() => setAuthPromptVisible(false)}
        onConfirm={() => {
          setAuthPromptVisible(false);
          dispatch(requestAuthScreen('Register'));
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  userAvatarImg: {
    width: 40,
    height: 40,
  },
  userAvatarText: {
    color: colors.background,
    fontSize: 15,
    fontFamily: fonts.extraBold,
  },
  userAvatarTextLight: {
    color: colors.cream,
  },
  greetingCol: {
    flex: 1,
    justifyContent: 'center',
  },
  helloLabel: {
    color: colors.cream,
    fontSize: 15,
    fontFamily: fonts.bold,
    lineHeight: 19,
  },
  branchTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  branchTag: {
    color: colors.gold,
    fontSize: 11.5,
    fontFamily: fonts.semiBold,
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  headerIconBtnActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.background,
    zIndex: 10,
    elevation: 4,
  },
  cartBadgeText: {
    color: colors.background,
    fontSize: 10,
    fontFamily: fonts.extraBold,
  },
  searchPill: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 6,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 13.5,
    minHeight: 42,
  },
  filterEmoji: {
    fontSize: 12,
  },
  inlineFilterBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineFilterBtnActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  orderToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    gap: 4,
  },
  orderTab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  orderTabActive: {
    backgroundColor: colors.gold,
  },
  orderTabText: {
    color: colors.textSecondary,
    fontSize: 11.5,
    fontFamily: fonts.semiBold,
    textAlign: 'center',
  },
  orderTabTextActive: {
    color: colors.background,
    fontFamily: fonts.bold,
  },
  filterChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  filterChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  filterChipActive: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: fonts.semiBold,
  },
  filterChipTextActive: {
    color: colors.gold,
  },
  creamBody: {
    flex: 1,
    backgroundColor: creamTheme.bg,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 108,
  },
  listWithBasket: {
    paddingBottom: 172,
  },
  promoStrip: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  promoTitle: {
    color: colors.background,
    fontSize: 13,
    fontFamily: fonts.extraBold,
    letterSpacing: 0.4,
  },
  promoSub: {
    color: '#2B2210',
    fontSize: 11.5,
    fontFamily: fonts.semiBold,
    marginTop: 3,
  },
  catScroll: {
    gap: 8,
    paddingBottom: 10,
  },
  catPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    justifyContent: 'center',
  },
  catPillActive: {
    backgroundColor: colors.background,
    borderColor: colors.background,
  },
  catText: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.semiBold,
  },
  catTextActive: {
    color: colors.cream,
    fontFamily: fonts.bold,
  },
  countLabel: {
    color: creamTheme.textMuted,
    fontSize: 12,
    marginBottom: 10,
  },
  dishCard: {
    flexDirection: 'row',
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    overflow: 'hidden',
    marginBottom: 12,
    padding: 10,
    gap: 12,
  },
  dishImgWrap: {
    position: 'relative',
  },
  dishImg: {
    width: 98,
    height: 104,
    borderRadius: 12,
    backgroundColor: creamTheme.cardAlt,
  },
  wishBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(14, 13, 11, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dishBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  dietPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
    marginBottom: 5,
  },
  dietSymbolCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietSymbolText: {
    fontSize: 13,
    fontFamily: fonts.extraBold,
    lineHeight: 16,
  },
  dietEmoji: {
    fontSize: 13,
    lineHeight: 16,
  },
  dietPillHalal: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  dietTextHalal: {color: '#15803D'},
  dietPillVeg: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  dietTextVeg: {color: '#047857'},
  dietPillHot: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  dietTextHot: {color: '#DC2626'},
  dietPillGold: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  dietTextGold: {color: '#B45309'},
  dietPillBlue: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  dietTextBlue: {color: '#1D4ED8'},
  dietPillAmber: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  dietTextAmber: {color: '#92400E'},
  dietPillSlate: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  dietTextSlate: {color: '#475569'},
  dishTitle: {
    color: creamTheme.text,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
  dishDesc: {
    color: creamTheme.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  dishFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dishPrice: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 14.5,
  },
  addSmallBtn: {
    minHeight: 36,
    paddingHorizontal: 13,
    borderRadius: 9,
    backgroundColor: creamTheme.gold,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addSmallText: {
    color: colors.cream,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.gold,
    borderRadius: 9,
    height: 36,
  },
  qtyStepBtn: {
    width: 30,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 13,
    minWidth: 18,
    textAlign: 'center',
  },
  basketBarWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
  },
  basketBar: {
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  basketLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  basketText: {
    color: colors.background,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  basketRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  basketAction: {
    color: colors.background,
    fontSize: 14.5,
    fontFamily: fonts.extraBold,
  },
});
