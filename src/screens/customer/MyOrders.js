import React, {useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import AppTopBar from '../../components/AppTopBar';
import CustomDialog from '../../components/CustomDialog';
import GradientBox from '../../components/GradientBox';
import {showToast} from '../../components/Toast';
import {getBranchById} from '../../data/locations';
import {formatPence} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {requestAuthScreen} from '../../store/authSlice';
import {reorderItems} from '../../store/cartSlice';
import {setOrders} from '../../store/ordersSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

function formatOrderDate(value) {
  if (!value) {
    return 'Recent order';
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return String(value);
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy}, ${hh}:${min}`;
}

export default function MyOrders({navigation}) {
  const dispatch = useDispatch();
  const orders = useSelector(state => state.orders.orders);
  const selectedBranchId = useSelector(state => state.cart.selectedBranchId);
  const {isAuthenticated, user} = useSelector(state => state.auth);
  const branch = getBranchById(selectedBranchId);
  const [tab, setTab] = useState('all');
  const [authPromptVisible, setAuthPromptVisible] = useState(false);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  useEffect(() => {
    const queryUid =
      (isFirebaseConfigured() ? auth().currentUser?.uid : null) || user?.uid;
    if (!isAuthenticated || !isFirebaseConfigured() || !queryUid) {
      return undefined;
    }
    const unsub = firestore()
      .collection('orders')
      .where('userId', '==', queryUid)
      .onSnapshot(
        snapshot => {
          const docs = snapshot.docs
            .map(d => ({id: d.id, ...d.data()}))
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime(),
            );
          if (docs.length > 0) {
            dispatch(setOrders(docs));
          }
        },
        () => {},
      );
    return () => unsub();
  }, [dispatch, isAuthenticated, user?.uid]);

  const displayed = useMemo(() => {
    return orders.filter(o => {
      const matchBranch = (o.locationId || o.branchId) === selectedBranchId;
      if (!matchBranch) {
        return false;
      }
      if (tab === 'active') {
        return o.status !== 'completed' && o.status !== 'cancelled';
      }
      if (tab === 'past') {
        return o.status === 'completed' || o.status === 'cancelled';
      }
      return true;
    });
  }, [orders, selectedBranchId, tab]);

  function handleReorder(order) {
    if (!isAuthenticated) {
      setAuthPromptVisible(true);
      return;
    }
    dispatch(
      reorderItems({
        branchId: order.locationId || order.branchId,
        orderType: order.type || order.orderType,
        items: order.items,
      }),
    );
    showToast('success', 'Added to Basket', 'Review or edit your items.');
    navigation.navigate('Menu', {openCart: Date.now()});
  }

  return (
    <View style={styles.safe}>
      {/* Clean top bar — no repeated Watan logo */}
      <AppTopBar
        navigation={navigation}
        onCartPress={() => navigation.navigate('Menu')}
      />

      <FlatList
        style={styles.creamBody}
        data={displayed}
        keyExtractor={item => item.id}
        removeClippedSubviews={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.titleRow}>
              <View style={styles.titleIconWrap}>
                <ShoppingBag size={18} color={creamTheme.goldDark} />
              </View>
              <Text style={styles.title}>
                {appConfig.pages?.orders?.headerTitle || 'Your Orders'}
              </Text>
              <View style={styles.branchPill}>
                <Text style={styles.branchPillText} numberOfLines={1}>
                  {branch.area}
                </Text>
              </View>
            </View>

            <View style={styles.tabRow}>
              {[
                {id: 'all', label: 'All'},
                {id: 'active', label: 'Active'},
                {id: 'past', label: 'Past'},
              ].map(t => {
                const active = tab === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.tab, active && styles.tabActive]}
                    onPress={() => setTab(t.id)}
                    activeOpacity={0.85}>
                    <Text
                      style={[styles.tabText, active && styles.tabTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <ReceiptText size={26} color={creamTheme.goldDark} />
            </View>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySub}>
              Explore our Afghan &amp; Pakistani charcoal grill menu to place
              your first order at {branch.name}.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Menu')}
              activeOpacity={0.9}>
              <GradientBox style={styles.exploreBtn}>
                <Text style={styles.exploreBtnText}>Browse Menu</Text>
                <ArrowRight size={15} color={colors.background} />
              </GradientBox>
            </TouchableOpacity>
          </View>
        }
        renderItem={({item}) => {
          const statusRaw = String(item.status || 'processing').toLowerCase();
          const isCompleted =
            statusRaw === 'completed' || statusRaw === 'delivered';
          const isCancelled = statusRaw === 'cancelled';
          const isAccepted = statusRaw === 'accepted';
          const isReady = statusRaw === 'ready';
          const totalItemsCount = Array.isArray(item.items)
            ? item.items.reduce((sum, i) => sum + (i.quantity || 1), 0)
            : 0;
          const isDelivery =
            (item.orderType || item.type || 'collection') === 'delivery';

          const pillLabel = isCompleted
            ? isDelivery
              ? 'DELIVERED'
              : 'COLLECTED'
            : isCancelled
              ? 'CANCELLED'
              : isAccepted
                ? 'ACCEPTED'
                : isReady
                  ? 'READY'
                  : 'PROCESSING';

          const stripMessage = isCompleted
            ? isDelivery
              ? 'Order delivered successfully to your door'
              : 'Order collected successfully'
            : isCancelled
              ? 'This order was cancelled'
              : isReady
                ? 'Order is ready for pickup'
                : isAccepted
                  ? 'Order accepted — being prepared'
                  : 'Your order is being prepared fresh';

          const progressStep = isCompleted
            ? 3
            : isReady
              ? 2
              : isAccepted
                ? 1
                : 1;
          const itemsList = Array.isArray(item.items) ? item.items : [];
          const itemsPreviewText = itemsList
            .map(i => `${i.quantity || 1}x ${i.name}`)
            .join(' · ');

          return (
            <View style={[styles.card, cardShadow]}>
              {/* Header row */}
              <View style={styles.cardTop}>
                <View style={styles.receiptIconBox}>
                  <ReceiptText size={17} color={creamTheme.goldDark} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.orderId} numberOfLines={1}>
                    {item.id}
                  </Text>
                  <Text style={styles.branchSub} numberOfLines={1}>
                    {item.branchName || branch.name} ·{' '}
                    {isDelivery ? 'Delivery' : 'Collection'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    isCompleted && styles.donePill,
                    isCancelled && styles.cancelledPill,
                    isAccepted && styles.acceptedPill,
                    isReady && styles.readyPill,
                  ]}>
                  {isCompleted || isAccepted ? (
                    <CheckCircle2
                      size={12}
                      color={isCompleted ? creamTheme.greenText : '#1D4ED8'}
                    />
                  ) : (
                    <Clock
                      size={12}
                      color={
                        isCancelled
                          ? creamTheme.redText
                          : isReady
                            ? '#6D28D9'
                            : creamTheme.goldPillText
                      }
                    />
                  )}
                  <Text
                    style={[
                      styles.statusText,
                      isCompleted && styles.doneText,
                      isCancelled && styles.cancelledText,
                      isAccepted && styles.acceptedText,
                      isReady && styles.readyText,
                    ]}>
                    {pillLabel}
                  </Text>
                </View>
              </View>

              {/* Date row */}
              <View style={styles.dateRow}>
                <Calendar size={12.5} color={creamTheme.textMuted} />
                <Text style={styles.dateText}>
                  {formatOrderDate(item.createdAt)}
                </Text>
              </View>

              {/* Dish Thumbnails + Items Preview */}
              {itemsList.length > 0 ? (
                <View style={styles.dishPreviewBox}>
                  <View style={styles.thumbStack}>
                    {itemsList.slice(0, 3).map((dish, dIdx) =>
                      dish.image ? (
                        <Image
                          key={`${item.id}-img-${dIdx}`}
                          source={{uri: dish.image}}
                          style={[
                            styles.dishThumb,
                            dIdx > 0 && styles.dishThumbOverlap,
                          ]}
                          resizeMode="cover"
                        />
                      ) : null,
                    )}
                  </View>
                  <Text style={styles.dishPreviewText} numberOfLines={2}>
                    {itemsPreviewText}
                  </Text>
                </View>
              ) : null}

              {/* Mini Progress Bar for Active Orders */}
              {!isCompleted && !isCancelled ? (
                <View style={styles.progressWrap}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        {width: `${Math.round((progressStep / 3) * 100)}%`},
                      ]}
                    />
                  </View>
                  <View style={styles.progressLabels}>
                    <Text style={styles.progressStepActive}>Accepted</Text>
                    <Text
                      style={
                        progressStep >= 1
                          ? styles.progressStepActive
                          : styles.progressStep
                      }>
                      Preparing
                    </Text>
                    <Text
                      style={
                        progressStep >= 2
                          ? styles.progressStepActive
                          : styles.progressStep
                      }>
                      {isDelivery ? 'On Way' : 'Ready'}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Summary box: ITEMS | TOTAL AMOUNT */}
              <View style={styles.summaryBox}>
                <View style={styles.summaryCol}>
                  <Text style={styles.summaryLabel}>ITEMS</Text>
                  <Text style={styles.summaryValue}>
                    {totalItemsCount} {totalItemsCount === 1 ? 'Item' : 'Items'}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryCol}>
                  <Text style={styles.summaryLabel}>TOTAL PAID</Text>
                  <Text style={styles.summaryTotal}>
                    {formatPence(item.totalPence)}
                  </Text>
                </View>
              </View>

              {/* Bottom status strip */}
              <View
                style={[
                  styles.statusStrip,
                  isCompleted && styles.statusStripDone,
                  isReady && styles.statusStripReady,
                ]}>
                {isCompleted ? (
                  <CheckCircle2 size={14} color={creamTheme.greenText} />
                ) : (
                  <UtensilsCrossed
                    size={14}
                    color={isReady ? '#6D28D9' : creamTheme.textSecondary}
                  />
                )}
                <Text
                  style={[
                    styles.statusStripText,
                    isCompleted && styles.statusStripTextDone,
                    isReady && styles.statusStripTextReady,
                  ]}>
                  {stripMessage}
                </Text>
              </View>

              {/* Full-width Split Action Buttons */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.reorderBtn}
                  onPress={() => handleReorder(item)}
                  activeOpacity={0.85}>
                  <RotateCcw size={14} color={creamTheme.goldDark} />
                  <Text style={styles.reorderText}>Reorder</Text>
                </TouchableOpacity>

                {!isCompleted && !isCancelled ? (
                  <TouchableOpacity
                    style={styles.trackTouch}
                    onPress={() =>
                      navigation.navigate('CheckoutFlow', {
                        screen: 'OrderTracker',
                        params: {orderId: item.id},
                      })
                    }
                    activeOpacity={0.9}>
                    <GradientBox style={styles.trackBtn}>
                      <Text style={styles.trackText}>Track Live</Text>
                      <ArrowRight size={14} color={colors.background} />
                    </GradientBox>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      <CustomDialog
        visible={authPromptVisible}
        title="Create Account to Order"
        message="Please create an account or sign in to reorder items and checkout."
        showCancel
        cancelLabel="Cancel"
        confirmLabel="Create Account"
        onClose={() => setAuthPromptVisible(false)}
        onConfirm={() => {
          setAuthPromptVisible(false);
          dispatch(requestAuthScreen('Register'));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  creamBody: {flex: 1, backgroundColor: creamTheme.bg},
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 112,
  },
  headerBlock: {
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  titleIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: creamTheme.text,
    fontSize: 22,
    fontFamily: fonts.bold,
    flex: 1,
  },
  branchPill: {
    backgroundColor: creamTheme.goldPillBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(196, 154, 69, 0.35)',
  },
  branchPillText: {
    color: creamTheme.goldDark,
    fontSize: 11,
    fontFamily: fonts.bold,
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
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: colors.background,
  },
  tabText: {
    color: creamTheme.textSecondary,
    fontSize: 13,
    fontFamily: fonts.semiBold,
  },
  tabTextActive: {
    color: colors.gold,
    fontFamily: fonts.bold,
  },
  emptyBox: {
    paddingVertical: 52,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  emptySub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  exploreBtn: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  exploreBtnText: {
    color: colors.background,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 15,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  receiptIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: creamTheme.goldPillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderId: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  branchSub: {
    color: creamTheme.goldDark,
    fontSize: 11.5,
    fontFamily: fonts.semiBold,
    marginTop: 1,
  },
  dishPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
  },
  thumbStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dishThumb: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: creamTheme.card,
    backgroundColor: creamTheme.cardAlt,
  },
  dishThumbOverlap: {
    marginLeft: -10,
  },
  dishPreviewText: {
    flex: 1,
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.medium,
    lineHeight: 18,
  },
  progressWrap: {
    marginTop: 10,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: creamTheme.cardAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: creamTheme.gold,
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressStep: {
    color: creamTheme.textMuted,
    fontSize: 10.5,
    fontFamily: fonts.medium,
  },
  progressStepActive: {
    color: creamTheme.goldDark,
    fontSize: 10.5,
    fontFamily: fonts.bold,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: creamTheme.goldPillBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  donePill: {
    backgroundColor: creamTheme.greenBg,
  },
  cancelledPill: {
    backgroundColor: creamTheme.redBg,
  },
  acceptedPill: {
    backgroundColor: '#DBEAFE',
  },
  readyPill: {
    backgroundColor: '#EDE9FE',
  },
  statusText: {
    color: creamTheme.goldPillText,
    fontSize: 10.5,
    fontFamily: fonts.bold,
    letterSpacing: 0.4,
  },
  doneText: {
    color: creamTheme.greenText,
  },
  cancelledText: {
    color: creamTheme.redText,
  },
  acceptedText: {
    color: '#1D4ED8',
  },
  readyText: {
    color: '#6D28D9',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  dateText: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.medium,
  },
  summaryBox: {
    marginTop: 12,
    backgroundColor: creamTheme.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: creamTheme.border,
  },
  summaryLabel: {
    color: creamTheme.textMuted,
    fontSize: 10,
    fontFamily: fonts.semiBold,
    letterSpacing: 0.8,
  },
  summaryValue: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.bold,
    marginTop: 2,
  },
  summaryTotal: {
    color: creamTheme.goldDark,
    fontSize: 16,
    fontFamily: fonts.extraBold,
    marginTop: 1,
  },
  statusStrip: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusStripDone: {
    backgroundColor: creamTheme.greenBg,
    borderColor: 'rgba(30, 126, 52, 0.2)',
  },
  statusStripReady: {
    backgroundColor: '#F3E8FF',
    borderColor: 'rgba(109, 40, 217, 0.2)',
  },
  statusStripText: {
    color: creamTheme.textSecondary,
    fontSize: 12,
    fontFamily: fonts.semiBold,
    flex: 1,
  },
  statusStripTextDone: {
    color: creamTheme.greenText,
  },
  statusStripTextReady: {
    color: '#6D28D9',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  reorderBtn: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(196, 154, 69, 0.45)',
    backgroundColor: creamTheme.goldPillBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reorderText: {
    color: creamTheme.goldDark,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  trackTouch: {
    flex: 1,
    minHeight: 42,
  },
  trackBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  trackText: {
    color: colors.background,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
});
