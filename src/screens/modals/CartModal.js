import React, {useEffect, useState} from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import GradientBox from '../../components/GradientBox';
import {getBranchById} from '../../data/locations';
import {formatPence} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {removeFromCart, updateQuantity} from '../../store/cartSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

export default function CartModal({visible, onClose, onCheckout}) {
  const insets = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const dispatch = useDispatch();
  const {items, selectedBranchId, orderType} = useSelector(state => state.cart);
  const branch = getBranchById(selectedBranchId);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  if (!visible) {
    return null;
  }

  const totalItemsQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalPence = items.reduce(
    (sum, item) => sum + item.unitPricePence * item.quantity,
    0,
  );
  const freeDeliveryUnlocked =
    subtotalPence >= branch.freeDeliveryThresholdPence;
  const deliveryFeePence =
    orderType === 'delivery' && items.length > 0
      ? freeDeliveryUnlocked
        ? 0
        : branch.deliveryFeePence
      : 0;
  const totalPence = subtotalPence + deliveryFeePence;
  const estMins =
    orderType === 'delivery' ? branch.deliveryMins : branch.collectionMins;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, {height: Math.round(height * 0.85)}]}>
          <View style={styles.handle} />

          {/* Header matching Reference Image 1: Review Items */}
          <View style={styles.header}>
            <View style={styles.flex}>
              <Text style={styles.headerTitle}>
                {appConfig.pages?.cart?.headerTitle || 'Review Items'}
              </Text>
              <Text style={styles.headerSub}>
                {totalItemsQty} {totalItemsQty === 1 ? 'item' : 'items'} in your
                basket · {branch.area}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={creamTheme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Estimated Prep Time Card */}
            <View style={[styles.prepCard, cardShadow]}>
              <View style={styles.prepIconBox}>
                <Clock size={20} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.prepLabel}>Estimated Prep Time</Text>
                <Text style={styles.prepValue}>
                  {Math.max(15, estMins - 5)} – {estMins} Minutes
                </Text>
              </View>
              <View style={styles.freshPill}>
                <Text style={styles.freshPillText}>Freshly Prepared</Text>
              </View>
            </View>

            {/* Hungry for more? Card */}
            <TouchableOpacity
              style={[styles.moreCard, cardShadow]}
              onPress={onClose}
              activeOpacity={0.85}>
              <View style={styles.morePlusCircle}>
                <Plus size={18} color={creamTheme.goldDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.moreTitle}>Hungry for more?</Text>
                <Text style={styles.moreSub}>
                  Add more items to your basket
                </Text>
              </View>
              <ChevronRight size={18} color={creamTheme.goldDark} />
            </TouchableOpacity>

            {/* Basket Items */}
            {items.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Your basket is empty</Text>
                <Text style={styles.emptySub}>
                  Add freshly grilled kebabs, karahis, or naan from the menu.
                </Text>
              </View>
            ) : (
              items.map(item => (
                <View key={item.cartItemId} style={[styles.itemCard, cardShadow]}>
                  <View style={styles.flex}>
                    <View style={styles.itemTitleRow}>
                      <View
                        style={[
                          styles.dietDot,
                          item.isVeg ? styles.vegDot : styles.nonVegDot,
                        ]}
                      />
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.name}
                      </Text>
                    </View>
                    {item.selectedModifiers?.length > 0 ? (
                      <Text style={styles.itemMeta}>
                        {item.selectedModifiers.map(m => m.label).join(' · ')}
                      </Text>
                    ) : null}
                    {item.notes ? (
                      <Text style={styles.itemNote}>Note: {item.notes}</Text>
                    ) : null}
                    <Text style={styles.unitPrice}>
                      {formatPence(item.unitPricePence)}
                    </Text>
                  </View>

                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={styles.stepMinusBtn}
                      onPress={() => {
                        if (item.quantity <= 1) {
                          dispatch(removeFromCart(item.cartItemId));
                        } else {
                          dispatch(
                            updateQuantity({
                              cartItemId: item.cartItemId,
                              delta: -1,
                            }),
                          );
                        }
                      }}>
                      <Minus size={15} color={creamTheme.text} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.stepPlusBtn}
                      onPress={() =>
                        dispatch(
                          updateQuantity({
                            cartItemId: item.cartItemId,
                            delta: 1,
                          }),
                        )
                      }>
                      <Plus size={15} color={colors.background} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}

            {/* Price Details Card */}
            {items.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Price Details</Text>
                <View style={[styles.priceCard, cardShadow]}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Item Total</Text>
                    <Text style={styles.summaryVal}>
                      {formatPence(subtotalPence)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      {orderType === 'delivery'
                        ? 'Delivery Fee'
                        : 'Preparation Fee'}
                    </Text>
                    <Text
                      style={[
                        styles.summaryVal,
                        (orderType !== 'delivery' || freeDeliveryUnlocked) &&
                          styles.freeText,
                      ]}>
                      {orderType === 'delivery'
                        ? freeDeliveryUnlocked
                          ? 'FREE'
                          : formatPence(deliveryFeePence)
                        : 'FREE'}
                    </Text>
                  </View>
                  <View style={styles.priceDivider} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>Amount Payable</Text>
                    <Text style={styles.totalVal}>
                      {formatPence(totalPence)}
                    </Text>
                  </View>
                </View>

                {/* Safety & Hygiene Card */}
                <View style={styles.hygieneCard}>
                  <View style={styles.hygieneIconCircle}>
                    <ShieldCheck size={18} color={creamTheme.greenText} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.hygieneTitle}>
                      Safety &amp; Hygiene Guaranteed
                    </Text>
                    <Text style={styles.hygieneSub}>
                      100% Halal certified · Trained chefs preparing your food
                    </Text>
                  </View>
                </View>
              </>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.footer,
              {paddingBottom: Math.max(insets.bottom, 16)},
            ]}>
            <TouchableOpacity
              disabled={items.length === 0}
              onPress={onCheckout}
              activeOpacity={0.9}>
              <GradientBox
                style={[
                  styles.checkoutBtn,
                  items.length === 0 && styles.disabledBtn,
                ]}>
                <Text style={styles.checkoutText}>Proceed to Checkout</Text>
                <ArrowRight size={18} color={colors.background} />
              </GradientBox>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: creamTheme.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: creamTheme.gold,
    alignSelf: 'center',
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  headerTitle: {
    color: creamTheme.text,
    fontSize: 22,
    fontFamily: fonts.bold,
  },
  headerSub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {flex: 1},
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 110,
  },
  prepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 14,
    marginBottom: 12,
  },
  prepIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: creamTheme.goldPillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prepLabel: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.medium,
  },
  prepValue: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
    marginTop: 1,
  },
  freshPill: {
    backgroundColor: colors.background,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  freshPillText: {
    color: colors.gold,
    fontSize: 11,
    fontFamily: fonts.bold,
  },
  moreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 14,
    marginBottom: 12,
  },
  morePlusCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: creamTheme.goldPillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreTitle: {
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  moreSub: {
    color: creamTheme.textMuted,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  emptyBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    color: creamTheme.text,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  emptySub: {
    color: creamTheme.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 14,
    marginBottom: 10,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dietDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  vegDot: {backgroundColor: '#1E7E34'},
  nonVegDot: {backgroundColor: creamTheme.goldDark},
  itemName: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  itemMeta: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
  itemNote: {
    color: creamTheme.goldDark,
    fontSize: 12,
    fontFamily: fonts.medium,
    marginTop: 2,
  },
  unitPrice: {
    color: creamTheme.goldDark,
    fontSize: 14,
    fontFamily: fonts.bold,
    marginTop: 4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: creamTheme.bg,
    borderRadius: 12,
    padding: 4,
  },
  stepMinusBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 14.5,
    minWidth: 20,
    textAlign: 'center',
  },
  sectionTitle: {
    color: creamTheme.text,
    fontSize: 17,
    fontFamily: fonts.bold,
    marginTop: 10,
    marginBottom: 10,
  },
  priceCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 16,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: creamTheme.textSecondary,
    fontSize: 14,
    fontFamily: fonts.medium,
  },
  summaryVal: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 14.5,
  },
  freeText: {
    color: creamTheme.greenText,
  },
  priceDivider: {
    height: 1,
    backgroundColor: creamTheme.border,
    marginVertical: 2,
  },
  totalLabel: {
    color: creamTheme.text,
    fontSize: 16.5,
    fontFamily: fonts.bold,
  },
  totalVal: {
    color: creamTheme.goldDark,
    fontFamily: fonts.extraBold,
    fontSize: 19,
  },
  hygieneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: creamTheme.greenBg,
    borderWidth: 1,
    borderColor: 'rgba(30, 126, 52, 0.2)',
    padding: 13,
  },
  hygieneIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(30, 126, 52, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hygieneTitle: {
    color: creamTheme.greenText,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  hygieneSub: {
    color: '#2D6A3E',
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
    backgroundColor: creamTheme.card,
    elevation: 12,
  },
  checkoutBtn: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  checkoutText: {
    color: colors.background,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
});
