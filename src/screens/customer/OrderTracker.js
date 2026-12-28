import React, {useEffect, useState} from 'react';
import {
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowLeft, Check, Copy, MapPin, Phone} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import GradientBox from '../../components/GradientBox';
import LuxuryHeader from '../../components/LuxuryHeader';
import {showToast} from '../../components/Toast';
import {getBranchById} from '../../data/locations';
import {formatPence} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {firestore, isFirebaseConfigured} from '../../services/firebase';
import {updateOrderStatus} from '../../store/ordersSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

const STATUS_INDEX = {
  placed: 0,
  accepted: 1,
  preparing: 2,
  ready: 3,
  out_for_delivery: 3,
  completed: 4,
};

export default function OrderTracker({navigation, route}) {
  const dispatch = useDispatch();
  const {orderId} = route.params || {};
  const orders = useSelector(state => state.orders.orders);
  const order = orders.find(o => o.id === orderId) || orders[0];
  const [livePaymentStatus, setLivePaymentStatus] = useState(
    order?.paymentStatus || 'paid',
  );
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  useEffect(() => {
    if (!order?.id || !isFirebaseConfigured()) {
      return undefined;
    }
    const unsub = firestore()
      .collection('orders')
      .doc(order.id)
      .onSnapshot(
        doc => {
          const data = doc.data();
          if (data?.status) {
            dispatch(updateOrderStatus({orderId: order.id, status: data.status}));
          }
          if (data?.paymentStatus) {
            setLivePaymentStatus(data.paymentStatus);
          }
        },
        () => {},
      );

    // Reliable fallback poll via server GET /api/orders (works even with custom userIds)
    let cancelled = false;
    let pollTimer = null;
    firestore()
      .collection('config')
      .doc('app')
      .get()
      .then(cfgSnap => {
        const base = (cfgSnap.data()?.stripeBackendUrl || '').replace(/\/+$/, '');
        if (!base || cancelled) {
          return;
        }
        const fetchLive = () => {
          fetch(`${base}/api/orders?id=${encodeURIComponent(order.id)}`)
            .then(r => (r.ok ? r.json() : null))
            .then(json => {
              if (cancelled || !json?.exists || !json.order) {
                return;
              }
              if (json.order.status) {
                dispatch(
                  updateOrderStatus({
                    orderId: order.id,
                    status: json.order.status,
                  }),
                );
              }
              if (json.order.paymentStatus) {
                setLivePaymentStatus(json.order.paymentStatus);
              }
            })
            .catch(() => {});
        };
        fetchLive();
        pollTimer = setInterval(fetchLive, 3000);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (pollTimer) {
        clearInterval(pollTimer);
      }
      unsub();
    };
  }, [dispatch, order?.id]);

  if (!order) {
    return null;
  }

  const branch = getBranchById(order.locationId || order.branchId);
  const currentStep = STATUS_INDEX[order.status] ?? 0;

  const steps = [
    {title: 'Order Placed', sub: 'Received & logged'},
    {title: 'Accepted by Kitchen', sub: `Confirmed by ${branch.name}`},
    {title: 'Preparing your meal', sub: 'Fresh on the charcoal grill'},
    {
      title: 'Ready',
      sub:
        order.orderType === 'delivery'
          ? 'Awaiting dispatch'
          : 'Ready for counter collection',
    },
    {
      title:
        order.orderType === 'delivery' ? 'Out for Delivery' : 'Collected',
      sub: `Est. ${order.estimatedTime}`,
    },
  ];

  async function handleCopyOrderId() {
    await Share.share({message: `Watan Order #${order.id}`});
    showToast('success', 'Order Reference', `#${order.id} ready to share.`);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        style={styles.creamBody}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Clean Obsidian Luxury Header */}
        <LuxuryHeader style={styles.darkHeader}>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() =>
                navigation.navigate('CustomerTabs', {screen: 'Orders'})
              }>
              <ArrowLeft size={20} color={colors.gold} />
            </TouchableOpacity>
            <Text style={styles.headerNavLabel}>
              {appConfig.pages?.tracker?.headerSubtitle || 'Live Order Status'}
            </Text>
            <View style={styles.topSpacer} />
          </View>

          <View style={styles.confirmHero}>
            <View style={styles.checkCircle}>
              <Check size={24} color={colors.cream} />
            </View>
            <Text style={styles.title}>
              {appConfig.pages?.tracker?.headerTitle ? (
                appConfig.pages.tracker.headerTitle
              ) : (
                <>
                  Order <Text style={styles.titleItalic}>confirmed.</Text>
                </>
              )}
            </Text>

            <View style={styles.idRow}>
              <TouchableOpacity style={styles.idPill} onPress={handleCopyOrderId}>
                <Text style={styles.idText}>#{order.id}</Text>
                <Copy size={13} color={colors.gold} />
              </TouchableOpacity>
              <View style={styles.paidPill}>
                <Text style={styles.paidText}>
                  {livePaymentStatus === 'paid'
                    ? '✓ Paid'
                    : livePaymentStatus === 'pending'
                      ? 'Pending'
                      : livePaymentStatus}
                </Text>
              </View>
            </View>
          </View>
        </LuxuryHeader>

        <View style={styles.contentPad}>
          {/* Live Vertical Stepper */}
          <View style={[styles.card, cardShadow]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionEyebrow}>LIVE TRACKER</Text>
              <Text style={styles.etaText}>Est. {order.estimatedTime}</Text>
            </View>

            {steps.map((st, idx) => {
              const done = idx < currentStep;
              const active = idx === currentStep;
              const isLast = idx === steps.length - 1;
              return (
                <View key={st.title} style={styles.stepRow}>
                  <View style={styles.stepLeft}>
                    <View
                      style={[
                        styles.stepDot,
                        done && styles.stepDotDone,
                        active && styles.stepDotActive,
                      ]}>
                      {done ? (
                        <Check size={12} color={colors.cream} />
                      ) : active ? (
                        <View style={styles.activeInner} />
                      ) : null}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.stepLine,
                          done && styles.stepLineDone,
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.stepBody}>
                    <Text
                      style={[
                        styles.stepTitle,
                        (done || active) && styles.stepTitleActive,
                      ]}>
                      {st.title}
                    </Text>
                    <Text style={styles.stepSub}>{st.sub}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Branch + Receipt */}
          <View style={[styles.card, cardShadow]}>
            <View style={styles.branchRow}>
              <MapPin size={16} color={creamTheme.gold} />
              <View style={styles.flex}>
                <Text style={styles.branchTitle}>{order.branchName}</Text>
                <Text style={styles.branchAddr}>{branch.address}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => Linking.openURL(branch.phoneHref)}>
              <Phone size={14} color={creamTheme.goldDark} />
              <Text style={styles.callText}>
                Call Restaurant ({branch.phone})
              </Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            {order.items.map((item, idx) => (
              <View key={`${item.menuItemId}-${idx}`} style={styles.receiptRow}>
                <Text style={styles.receiptItem}>
                  {item.quantity}x {item.name}
                </Text>
                <Text style={styles.receiptPrice}>
                  {formatPence(item.unitPricePence * item.quantity)}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.receiptRow}>
              <Text style={styles.sumLabel}>Subtotal</Text>
              <Text style={styles.receiptPrice}>
                {formatPence(order.subtotalPence)}
              </Text>
            </View>
            {order.discountPence > 0 ? (
              <View style={styles.receiptRow}>
                <Text style={styles.sumLabel}>Promo ({order.promoCode})</Text>
                <Text
                  style={[styles.receiptPrice, {color: creamTheme.greenText}]}>
                  -{formatPence(order.discountPence)}
                </Text>
              </View>
            ) : null}
            <View style={styles.receiptRow}>
              <Text style={styles.sumLabel}>Delivery Fee</Text>
              <Text style={styles.receiptPrice}>
                {formatPence(order.deliveryFeePence || 0)}
              </Text>
            </View>
            <View style={[styles.receiptRow, styles.totalGap]}>
              <Text style={styles.totalLabel}>Total (incl. 20% VAT)</Text>
              <Text style={styles.totalVal}>
                {formatPence(order.totalPence)}
              </Text>
            </View>
            <Text style={styles.paidVia}>
              Paid via {order.paymentMethod || 'Google Pay / Card'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('CustomerTabs', {screen: 'Menu'})
            }
            activeOpacity={0.9}>
            <GradientBox style={styles.homeBtn}>
              <Text style={styles.homeBtnText}>Back to Menu</Text>
            </GradientBox>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.background},
  flex: {flex: 1},
  creamBody: {flex: 1, backgroundColor: creamTheme.bg},
  scroll: {paddingBottom: 32},
  darkHeader: {
    backgroundColor: colors.background,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 22,
  },
  topRow: {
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
  headerNavLabel: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  confirmHero: {
    alignItems: 'center',
    marginTop: 8,
  },
  checkCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: {
    color: colors.cream,
    fontSize: 26,
    fontFamily: fonts.bold,
  },
  titleItalic: {
    color: colors.gold,
    fontFamily: fonts.boldItalic,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  idText: {
    color: colors.cream,
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
  },
  paidPill: {
    backgroundColor: colors.successSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  paidText: {
    color: colors.success,
    fontSize: 12,
    fontFamily: fonts.bold,
  },
  contentPad: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 16,
    marginBottom: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionEyebrow: {
    color: creamTheme.goldDark,
    fontSize: 11.5,
    fontFamily: fonts.bold,
    letterSpacing: 1.4,
  },
  etaText: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepLeft: {
    alignItems: 'center',
    width: 22,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: creamTheme.border,
    backgroundColor: creamTheme.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: creamTheme.greenText,
    borderColor: creamTheme.greenText,
  },
  stepDotActive: {
    borderColor: creamTheme.gold,
  },
  activeInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: creamTheme.gold,
  },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: 22,
    backgroundColor: creamTheme.border,
    marginVertical: 2,
  },
  stepLineDone: {
    backgroundColor: creamTheme.greenText,
  },
  stepBody: {
    flex: 1,
    paddingBottom: 16,
  },
  stepTitle: {
    color: creamTheme.textMuted,
    fontSize: 14.5,
    fontFamily: fonts.semiBold,
  },
  stepTitleActive: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
  },
  stepSub: {
    color: creamTheme.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  branchTitle: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  branchAddr: {
    color: creamTheme.textMuted,
    fontSize: 12.5,
    marginTop: 2,
  },
  callBtn: {
    marginTop: 12,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: creamTheme.border,
    backgroundColor: creamTheme.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callText: {
    color: creamTheme.goldDark,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  divider: {
    height: 1,
    backgroundColor: creamTheme.border,
    marginVertical: 12,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  receiptItem: {
    color: creamTheme.text,
    fontSize: 13.5,
    flex: 1,
  },
  receiptPrice: {
    color: creamTheme.text,
    fontFamily: fonts.medium,
    fontSize: 13.5,
  },
  sumLabel: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
  },
  totalGap: {
    marginTop: 6,
  },
  totalLabel: {
    color: creamTheme.text,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  totalVal: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  paidVia: {
    color: creamTheme.textMuted,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'right',
  },
  homeBtn: {
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeBtnText: {
    color: colors.background,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
});
