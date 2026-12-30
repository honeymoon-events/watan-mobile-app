import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useStripe} from '@stripe/stripe-react-native';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  MapPin,
  Plus,
  ShoppingBag,
  Tag,
  User,
} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GradientBox from '../../components/GradientBox';
import LuxuryHeader from '../../components/LuxuryHeader';
import {showToast} from '../../components/Toast';
import {
  getBranchById,
  isPostcodeValidForBranch,
} from '../../data/locations';
import {
  applyAdminLocationOverrides,
  subscribeLiveLocations,
} from '../../services/dietaryConfig';
import {formatPence} from '../../data/menuData';
import {
  evaluatePromo,
  evaluatePromoAsync,
  sendOrderNotification,
} from '../../services/api';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {createStripePaymentIntent} from '../../services/stripeService';
import {auth, firestore, isFirebaseConfigured} from '../../services/firebase';
import {requestAuthScreen, updateProfileFields} from '../../store/authSlice';
import {clearCart, setOrderType, setPromoCode} from '../../store/cartSlice';
import {addOrder} from '../../store/ordersSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

function generateUpcomingSlots(count = 5) {
  const slots = ['ASAP'];
  const now = new Date();
  const mins = now.getMinutes();
  const nextQuarter = Math.ceil((mins + 20) / 15) * 15;
  now.setMinutes(nextQuarter, 0, 0);
  for (let i = 0; i < count; i += 1) {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
    now.setMinutes(now.getMinutes() + 15);
  }
  return slots;
}

export default function CheckoutScreen({navigation}) {
  const dispatch = useDispatch();
  const {initPaymentSheet, presentPaymentSheet} = useStripe();
  const {items, selectedBranchId, orderType, promoCode} = useSelector(
    state => state.cart,
  );
  const {user, isAuthenticated, savedAddresses} = useSelector(
    state => state.auth,
  );
  const [locationOverrides, setLocationOverrides] = useState({});
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  const branch = useMemo(
    () =>
      applyAdminLocationOverrides(
        getBranchById(selectedBranchId),
        locationOverrides,
      ),
    [selectedBranchId, locationOverrides],
  );

  useEffect(() => {
    const unsubLocs = subscribeLiveLocations(setLocationOverrides);
    const unsubApp = subscribeAppConfig(setAppConfig);
    return () => {
      unsubLocs();
      unsubApp();
    };
  }, []);

  const defaultAddr =
    savedAddresses.find(a => a.isDefault) ||
    savedAddresses[0] || {
      id: '',
      line1: '',
      postcode: '',
    };

  const timeSlots = useMemo(() => generateUpcomingSlots(5), []);
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr.id);
  const [addressLine, setAddressLine] = useState(defaultAddr.line1);
  const [postcode, setPostcode] = useState(defaultAddr.postcode);

  useEffect(() => {
    const active =
      savedAddresses.find(a => a.id === selectedAddressId) ||
      savedAddresses.find(a => a.isDefault) ||
      savedAddresses[0];
    if (active) {
      setSelectedAddressId(active.id);
      const formattedLine = [active.line1, active.area, active.city]
        .filter(Boolean)
        .join(', ');
      setAddressLine(formattedLine || active.line1 || '');
      setPostcode(active.postcode || '');
    }
  }, [savedAddresses, selectedAddressId]);
  const [step, setStep] = useState('payment');
  const [timeSlot, setTimeSlot] = useState(timeSlots[0]);
  const nameParts = String(user?.fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const isDefaultGuest = user?.fullName === 'Watan Guest';
  const [firstName, setFirstName] = useState(
    user?.firstName || (!isDefaultGuest && nameParts[0]) || '',
  );
  const [lastName, setLastName] = useState(
    user?.lastName ||
      (!isDefaultGuest && nameParts.length > 1
        ? nameParts.slice(1).join(' ')
        : '') ||
      '',
  );
  const [phone, setPhone] = useState(user?.phone || '+44 ');
  const [email, setEmail] = useState(user?.email || '');

  useEffect(() => {
    if (user?.phone) {
      setPhone(user.phone);
    }
    if (user?.email) {
      setEmail(prev => prev || user.email);
    }
    if (user?.fullName && user.fullName !== 'Watan Guest') {
      const parts = user.fullName.trim().split(/\s+/);
      setFirstName(prev => prev || parts[0] || '');
      setLastName(prev => prev || parts.slice(1).join(' ') || '');
    }
  }, [user]);

  useEffect(() => {
    if (orderType === 'collection') {
      setStep('payment');
    }
  }, [orderType]);

  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const [promoInput, setPromoInput] = useState(promoCode || '');
  const [appliedPromo, setAppliedPromo] = useState(promoCode || '');
  const [promoOverride, setPromoOverride] = useState(null);
  const [loading, setLoading] = useState(false);

  const subtotalPence = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPricePence * i.quantity, 0),
    [items],
  );

  const postcodeValid = useMemo(
    () => isPostcodeValidForBranch(postcode, branch),
    [postcode, branch],
  );

  const meetsMinDelivery =
    orderType !== 'delivery' || subtotalPence >= branch.minOrderPence;

  const freeDeliveryUnlocked =
    subtotalPence >= branch.freeDeliveryThresholdPence;

  const deliveryFeePence =
    orderType === 'delivery'
      ? freeDeliveryUnlocked
        ? 0
        : branch.deliveryFeePence
      : 0;

  const promoResult = useMemo(
    () => promoOverride || evaluatePromo(appliedPromo, subtotalPence),
    [appliedPromo, promoOverride, subtotalPence],
  );

  const totalPence = Math.max(
    0,
    subtotalPence - promoResult.discountPence + deliveryFeePence,
  );
  const includedVatPence = Math.round(totalPence / 6);

  async function handleApplyPromo() {
    const res = await evaluatePromoAsync(promoInput, subtotalPence);
    if (!res.valid) {
      showToast('error', 'Promo Code', res.message);
      return;
    }
    setAppliedPromo(res.code);
    setPromoOverride(res);
    dispatch(setPromoCode(res.code));
    showToast('success', 'Promo Applied', res.message);
  }

  async function handlePay() {
    if (!isAuthenticated) {
      showToast(
        'info',
        'Account Required',
        'Please create an account or sign in to complete checkout.',
      );
      dispatch(requestAuthScreen('SignIn'));
      return;
    }
    if (items.length === 0) {
      showToast('error', 'Empty Basket', 'Add items before checking out.');
      return;
    }
    if (branch.isClosedOverride === true || branch.active === false) {
      showToast(
        'error',
        'Restaurant Closed',
        `${branch.name} is currently paused by the restaurant.`,
      );
      return;
    }
    if (orderType === 'collection' && branch.collectionEnabled === false) {
      showToast(
        'error',
        'Collection Unavailable',
        `Collection is currently paused at ${branch.name}.`,
      );
      return;
    }
    if (orderType === 'delivery' && branch.deliveryEnabled === false) {
      showToast(
        'error',
        'Delivery Unavailable',
        `Delivery is currently paused at ${branch.name}.`,
      );
      return;
    }
    if (orderType === 'delivery') {
      if (!addressLine.trim()) {
        showToast('error', 'Address Required', 'Enter your delivery address.');
        return;
      }
      if (!postcodeValid) {
        showToast(
          'error',
          'Delivery Unavailable',
          `${branch.name} delivers to ${branch.deliveryPostcodePrefixes.join(', ')}.`,
        );
        return;
      }
      if (!meetsMinDelivery) {
        showToast(
          'error',
          'Minimum Order £15.00',
          `Add ${formatPence(
            branch.minOrderPence - subtotalPence,
          )} more for delivery.`,
        );
        return;
      }
    }
    if (!firstName.trim() || !lastName.trim()) {
      showToast(
        'error',
        'Name Required',
        'Please enter both First Name and Last Name.',
      );
      return;
    }
    if (!phone.trim()) {
      showToast(
        'error',
        'Mobile Required',
        'Please enter your mobile number.',
      );
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showToast(
        'error',
        'Email Required',
        'Please enter a valid email address for your receipt.',
      );
      return;
    }

    setLoading(true);
    if (isFirebaseConfigured()) {
      try {
        const slotSnap = await Promise.race([
          firestore()
            .collection('orders')
            .where('locationId', '==', branch.id)
            .where('slot', '==', timeSlot)
            .get(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 3000),
          ),
        ]);
        const maxPerSlot = branch.maxOrdersPerSlot || 6;
        if (slotSnap.size >= maxPerSlot) {
          setLoading(false);
          showToast(
            'error',
            'Time Slot Full',
            `${timeSlot} has reached capacity (${maxPerSlot} orders). Please select another slot.`,
          );
          return;
        }
      } catch {
        // Proceed if offline, timeout, or rules restrict slot query
      }
    }

    const now = new Date();
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;
    const orderId = `WT-${dateStamp}-${String(
      Math.floor(10000 + Math.random() * 89999),
    )}`;

    const paymentLabel =
      Platform.OS === 'ios' ? 'Apple Pay / Card' : 'Google Pay / Card';

    try {
      // 1. Create Stripe PaymentIntent
      const {clientSecret, paymentIntentId} = await createStripePaymentIntent({
        amountPence: totalPence,
        currency: 'gbp',
        orderId,
        customer: {fullName, phone, email},
        branchName: branch.name,
        backendUrl: appConfig.stripeBackendUrl || '',
      });

      // 2. Initialise native Stripe PaymentSheet with Watan luxury styling
      const {error: initError} = await initPaymentSheet({
        merchantDisplayName: 'Watan Restaurant',
        paymentIntentClientSecret: clientSecret,
        returnURL: 'watanapp://stripe-redirect',
        defaultBillingDetails: {
          name: fullName.trim(),
          email: email.trim() || undefined,
          phone: phone.trim(),
          address:
            orderType === 'delivery'
              ? {
                  line1: addressLine,
                  postalCode: postcode,
                  country: 'GB',
                }
              : {country: 'GB'},
        },
        googlePay: {
          merchantCountryCode: 'GB',
          testEnv: true,
          currencyCode: 'GBP',
        },
        applePay: {
          merchantCountryCode: 'GB',
        },
        appearance: {
          colors: {
            primary: '#D4B275',
            background: '#0E0D0B',
            componentBackground: '#1A1814',
            componentBorder: '#2E2A22',
            componentDivider: '#2E2A22',
            primaryText: '#F7F5F0',
            secondaryText: '#C8C2B6',
            componentText: '#F7F5F0',
            placeholderText: '#8F897D',
            icon: '#D4B275',
          },
          shapes: {
            borderRadius: 12,
          },
        },
      });

      if (initError) {
        setLoading(false);
        showToast(
          'error',
          'Payment Setup Failed',
          initError.message || 'Unable to open Stripe payment sheet.',
        );
        return;
      }

      // 3. Present native Stripe PaymentSheet to user
      const {error: presentError} = await presentPaymentSheet();
      if (presentError) {
        setLoading(false);
        if (presentError.code === 'Canceled') {
          showToast(
            'info',
            'Payment Cancelled',
            'Your basket is saved. Tap Pay when ready.',
            {skipInbox: true},
          );
        } else {
          showToast(
            'error',
            'Payment Failed',
            presentError.message || 'Card was declined. Please try again.',
          );
        }
        return;
      }

      // 4. Payment succeeded — persist paid order to Firestore & Redux
      const orderRecord = {
        id: orderId,
        orderNumber: orderId,
        userId: user?.uid || 'guest',
        locationId: branch.id,
        branchId: branch.id,
        branchName: `${branch.name}${branch.subtitle ? ` (${branch.subtitle})` : ''}`,
        type: orderType,
        orderType,
        source: 'mobile',
        status: 'placed',
        paymentStatus: 'paid',
        paymentMethod: paymentLabel,
        stripePaymentIntentId: paymentIntentId,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        estimatedTime:
          timeSlot === 'ASAP'
            ? orderType === 'delivery'
              ? `~${branch.deliveryMins} mins`
              : `~${branch.collectionMins} mins`
            : timeSlot,
        slot: timeSlot,
        subtotalPence,
        discountPence: promoResult.discountPence,
        promoCode: promoResult.valid ? promoResult.code : '',
        deliveryFeePence,
        vatPence: Math.round(totalPence / 6),
        totalPence,
        refundedPence: 0,
        customerName: fullName.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
        },
        address:
          orderType === 'delivery' ? {line1: addressLine, postcode} : null,
        items: items.map(i => ({...i})),
      };

      let syncedToFirestore = false;
      const cleanBackend = String(appConfig.stripeBackendUrl || '')
        .trim()
        .replace(/\/+$/, '');

      if (cleanBackend && !cleanBackend.includes('your-watan-url')) {
        const orderCtrl = new AbortController();
        const orderTimer = setTimeout(() => orderCtrl.abort(), 5000);
        try {
          const resp = await fetch(`${cleanBackend}/api/orders`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            signal: orderCtrl.signal,
            body: JSON.stringify(orderRecord),
          });
          if (resp.ok) {
            syncedToFirestore = true;
          }
        } catch {
          // Fallback to direct Firestore write below
        } finally {
          clearTimeout(orderTimer);
        }
      }

      if (!syncedToFirestore && isFirebaseConfigured()) {
        if (!auth().currentUser) {
          await auth().signInAnonymously().catch(() => null);
        }
        const firestoreUid = auth().currentUser?.uid || user?.uid || 'guest';
        const firestoreOrder = {
          ...orderRecord,
          userId: firestoreUid,
          paymentStatus: 'pending',
        };
        try {
          await firestore()
            .collection('orders')
            .doc(orderId)
            .set(firestoreOrder, {merge: true});
          syncedToFirestore = true;
        } catch (fsErr) {
          if (fsErr?.code !== 'firestore/permission-denied') {
            throw fsErr;
          }
        }
      }

      sendOrderNotification({orderId, branchId: branch.id}).catch(() => {});

      const profilePatch = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullName,
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
      };
      dispatch(updateProfileFields(profilePatch));
      const activePhone = (phone.trim() || user?.phone || '').replace(/\s+/g, '');
      if (activePhone) {
        AsyncStorage.getItem(`@watan_profile_${activePhone}`)
          .then(raw => {
            const prev = raw ? JSON.parse(raw) : {};
            return AsyncStorage.setItem(
              `@watan_profile_${activePhone}`,
              JSON.stringify({...prev, ...(user || {}), ...profilePatch}),
            );
          })
          .catch(() => {});
      }
      const profileUid =
        user?.uid || (isFirebaseConfigured() ? auth().currentUser?.uid : null);
      if (isFirebaseConfigured() && profileUid) {
        firestore()
          .collection('users')
          .doc(profileUid)
          .set(profilePatch, {merge: true})
          .catch(() => {});
      }

      dispatch(addOrder(orderRecord));
      dispatch(clearCart());
      setLoading(false);
      showToast(
        syncedToFirestore ? 'success' : 'info',
        syncedToFirestore ? 'Payment Successful' : 'Order Paid (Sync Pending)',
        syncedToFirestore
          ? `Order ${orderId} confirmed via Stripe!`
          : `Order ${orderId} paid. Enable Anonymous Auth or public orders create in Firebase Rules to sync to Admin.`,
      );
      navigation.replace('OrderTracker', {orderId});
    } catch (err) {
      setLoading(false);
      showToast(
        'error',
        'Payment Error',
        err?.message || 'Unable to process payment. Please try again.',
      );
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.creamBody}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Clean Obsidian Luxury Header — No Repeated Logo */}
          <LuxuryHeader style={styles.darkHeader}>
            <View style={styles.topRow}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => navigation.goBack()}>
                <ArrowLeft size={20} color={colors.gold} />
              </TouchableOpacity>
              <Text style={styles.pageTitle}>
                {appConfig.pages?.checkout?.headerTitle || 'Review Order'}
              </Text>
              <View style={styles.topSpacer} />
            </View>
          </LuxuryHeader>

          <View style={styles.contentPad}>
            {/* Collection vs Delivery */}
            <View style={styles.toggleWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.toggleTab,
                  orderType === 'collection' && styles.toggleTabActive,
                ]}
                onPress={() => {
                  setStep('payment');
                  dispatch(setOrderType('collection'));
                }}>
                <ShoppingBag
                  size={13}
                  color={
                    orderType === 'collection'
                      ? colors.background
                      : creamTheme.textSecondary
                  }
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.toggleText,
                    orderType === 'collection' && styles.toggleTextActive,
                  ]}>
                  Collection (~{branch.collectionMins}m)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.toggleTab,
                  orderType === 'delivery' && styles.toggleTabActive,
                ]}
                onPress={() => {
                  setStep('payment');
                  dispatch(setOrderType('delivery'));
                }}>
                <Bike
                  size={13}
                  color={
                    orderType === 'delivery'
                      ? colors.background
                      : creamTheme.textSecondary
                  }
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.toggleText,
                    orderType === 'delivery' && styles.toggleTextActive,
                  ]}>
                  Delivery (~{branch.deliveryMins}m · Free £40+)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Clean Amazon-style Progress Stepper for Delivery */}
            {orderType === 'delivery' ? (
              <View style={styles.stepperWrap}>
                <TouchableOpacity
                  style={styles.stepItem}
                  onPress={() => setStep('address')}
                  activeOpacity={0.8}>
                  <View
                    style={[
                      styles.stepCircle,
                      step === 'address' && styles.stepCircleActive,
                      step === 'payment' && styles.stepCircleDone,
                    ]}>
                    <Text
                      style={[
                        styles.stepNum,
                        (step === 'address' || step === 'payment') &&
                          styles.stepNumActive,
                      ]}>
                      {step === 'payment' ? '✓' : '1'}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      step === 'address' && styles.stepLabelActive,
                    ]}>
                    Address
                  </Text>
                </TouchableOpacity>

                <View
                  style={[
                    styles.stepLine,
                    step === 'payment' && styles.stepLineActive,
                  ]}
                />

                <TouchableOpacity
                  style={styles.stepItem}
                  onPress={() => {
                    if (addressLine.trim() && postcodeValid) {
                      setStep('payment');
                    }
                  }}
                  activeOpacity={0.8}>
                  <View
                    style={[
                      styles.stepCircle,
                      step === 'payment' && styles.stepCircleActive,
                    ]}>
                    <Text
                      style={[
                        styles.stepNum,
                        step === 'payment' && styles.stepNumActive,
                      ]}>
                      2
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      step === 'payment' && styles.stepLabelActive,
                    ]}>
                    Payment & Confirm
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Delivery Step 1: Clean, Confusion-Free Address Selector */}
            {orderType === 'delivery' && step === 'address' ? (
              <View style={[styles.card, cardShadow]}>
                <View style={styles.addressHeaderRow}>
                  <View style={styles.cardHeaderInline}>
                    <MapPin size={17} color={creamTheme.gold} />
                    <Text style={styles.cardTitle}>
                      Select a delivery address ({savedAddresses.length})
                    </Text>
                  </View>
                </View>

                {savedAddresses.length === 0 ? (
                  <View style={styles.emptyAddrBox}>
                    <Text style={styles.emptyAddrTitle}>
                      No saved delivery addresses yet
                    </Text>
                    <Text style={styles.emptyAddrSub}>
                      Search your UK address with Google or enter it once for fast checkout.
                    </Text>
                  </View>
                ) : (
                  savedAddresses.map(addr => {
                    const isSelected = addr.id === selectedAddressId;
                    const fullLine = [
                      addr.line1,
                      addr.area,
                      addr.city,
                      addr.postcode,
                    ]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <TouchableOpacity
                        key={addr.id}
                        style={[
                          styles.savedAddrOption,
                          isSelected && styles.savedAddrOptionActive,
                        ]}
                        onPress={() => {
                          setSelectedAddressId(addr.id);
                          setAddressLine(
                            [addr.line1, addr.area, addr.city]
                              .filter(Boolean)
                              .join(', '),
                          );
                          setPostcode(addr.postcode || '');
                        }}
                        activeOpacity={0.85}>
                        <View style={styles.addrTopRow}>
                          <View
                            style={[
                              styles.radioOuter,
                              isSelected && styles.radioOuterActive,
                            ]}>
                            {isSelected ? (
                              <View style={styles.radioInner} />
                            ) : null}
                          </View>
                          <View style={styles.flex}>
                            <View style={styles.addrLabelRow}>
                              <Text style={styles.addrLabelTitle}>
                                {addr.fullName || addr.label || 'Saved Address'}
                              </Text>
                              {addr.isDefault ? (
                                <View style={styles.defaultTag}>
                                  <Text style={styles.defaultTagText}>
                                    Default
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={styles.addrOptionText}>
                              {fullLine}
                            </Text>
                            {addr.phone ? (
                              <Text style={styles.addrPhoneText}>
                                Phone: {addr.phone}
                              </Text>
                            ) : null}
                          </View>
                        </View>

                        {isSelected ? (
                          <View style={styles.addrActionGroup}>
                            <TouchableOpacity
                              onPress={() => {
                                if (!postcodeValid) {
                                  showToast(
                                    'error',
                                    'Delivery Unavailable',
                                    `${branch.name} delivers to ${branch.deliveryPostcodePrefixes.join(', ')}.`,
                                  );
                                  return;
                                }
                                setStep('payment');
                              }}
                              activeOpacity={0.9}>
                              <GradientBox style={styles.deliverHereBtn}>
                                <Text style={styles.deliverHereText}>
                                  Deliver to this address
                                </Text>
                              </GradientBox>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.editAddressOutlineBtn}
                              onPress={() =>
                                navigation.navigate('SavedAddresses', {
                                  initialMode: 'form',
                                  editAddr: addr,
                                  returnOnSave: true,
                                })
                              }
                              activeOpacity={0.85}>
                              <Edit3 size={14} color={creamTheme.text} />
                              <Text style={styles.editAddressOutlineText}>
                                Edit address
                              </Text>
                            </TouchableOpacity>
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })
                )}

                {!postcodeValid && savedAddresses.length > 0 ? (
                  <View style={[styles.statusBanner, styles.statusBannerErr]}>
                    <CheckCircle2 size={15} color={creamTheme.redText} />
                    <Text style={[styles.statusText, {color: creamTheme.redText}]}>
                      Outside {branch.name} delivery area ({branch.deliveryPostcodePrefixes.join(', ')})
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={styles.addNewAddrBottomBtn}
                  onPress={() =>
                    navigation.navigate('SavedAddresses', {
                      initialMode: 'form',
                      returnOnSave: true,
                    })
                  }
                  activeOpacity={0.85}>
                  <Plus size={16} color={creamTheme.goldDark} />
                  <Text style={styles.addNewAddrBottomText}>
                    Add a new delivery address
                  </Text>
                </TouchableOpacity>
              </View>
            ) : orderType === 'delivery' ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (savedAddresses.length > 0) {
                    setStep('address');
                  } else {
                    navigation.navigate('SavedAddresses', {
                      initialMode: 'form',
                      returnOnSave: true,
                    });
                  }
                }}
                style={[styles.deliveringBanner, cardShadow]}>
                <MapPin size={18} color={creamTheme.goldDark} />
                <View style={styles.flex}>
                  <Text style={styles.deliveringTitle} numberOfLines={1}>
                    {addressLine.trim()
                      ? `Delivering to ${fullName || 'Customer'}`
                      : 'Delivery Address'}
                  </Text>
                  <Text style={styles.deliveringSub} numberOfLines={2}>
                    {addressLine.trim()
                      ? `${addressLine}${postcode ? `, ${postcode}` : ''}`
                      : 'Tap Change to add your delivery address'}
                  </Text>
                </View>
                <Text style={styles.changeAddrLink}>Change</Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.card, cardShadow]}>
                <View style={styles.cardHeader}>
                  <MapPin size={17} color={creamTheme.gold} />
                  <Text style={styles.cardTitle}>Collection Branch</Text>
                </View>
                <Text style={styles.branchText}>{branch.name}</Text>
                <Text style={styles.branchSub}>{branch.address}</Text>
              </View>
            )}

            {/* Time Slots */}
            <View style={[styles.card, cardShadow]}>
              <View style={styles.cardHeader}>
                <Clock size={17} color={creamTheme.gold} />
                <Text style={styles.cardTitle}>
                  {orderType === 'delivery'
                    ? 'Delivery Time'
                    : 'Collection Time'}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.slotRow}>
                {timeSlots.map(slot => {
                  const active = timeSlot === slot;
                  return (
                    <TouchableOpacity
                      key={slot}
                      style={[styles.slotChip, active && styles.slotChipActive]}
                      onPress={() => setTimeSlot(slot)}>
                      <Text
                        style={[
                          styles.slotText,
                          active && styles.slotTextActive,
                        ]}>
                        {slot}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Contact Details (Mandatory First/Last Name, Email & Auto-filled Phone) */}
            {orderType === 'collection' || step === 'payment' ? (
              <>
                <View style={[styles.card, cardShadow]}>
                  <View style={styles.cardHeader}>
                    <User size={17} color={creamTheme.gold} />
                    <Text style={styles.cardTitle}>Contact Details</Text>
                  </View>
                  <View style={styles.nameRow}>
                    <View style={styles.flex}>
                      <Text style={styles.fieldLabel}>
                        First Name <Text style={styles.reqStar}>*</Text>
                      </Text>
                      <TextInput
                        value={firstName}
                        onChangeText={setFirstName}
                        placeholder="First Name"
                        placeholderTextColor={creamTheme.textMuted}
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.fieldLabel}>
                        Last Name <Text style={styles.reqStar}>*</Text>
                      </Text>
                      <TextInput
                        value={lastName}
                        onChangeText={setLastName}
                        placeholder="Last Name"
                        placeholderTextColor={creamTheme.textMuted}
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <Text style={[styles.fieldLabel, styles.inputGap]}>
                    Mobile Number <Text style={styles.reqStar}>*</Text>
                  </Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="+44 7700 900123"
                    placeholderTextColor={creamTheme.textMuted}
                    keyboardType="phone-pad"
                    style={styles.input}
                  />

                  <Text style={[styles.fieldLabel, styles.inputGap]}>
                    Email Address <Text style={styles.reqStar}>*</Text>
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={creamTheme.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                </View>

            {/* Promo Code */}
            <View style={[styles.card, cardShadow]}>
              <View style={styles.cardHeader}>
                <Tag size={17} color={creamTheme.gold} />
                <Text style={styles.cardTitle}>Promo Code & Offers</Text>
              </View>
              <View style={styles.promoRow}>
                <TextInput
                  value={promoInput}
                  onChangeText={setPromoInput}
                  placeholder="WELCOME10 or WATAN5"
                  placeholderTextColor={creamTheme.textMuted}
                  autoCapitalize="characters"
                  style={[styles.input, styles.flex]}
                />
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={handleApplyPromo}>
                  <Text style={styles.applyText}>Apply</Text>
                </TouchableOpacity>
              </View>
              {promoResult.valid ? (
                <Text style={styles.promoSuccess}>✓ {promoResult.message}</Text>
              ) : null}
            </View>

            {/* Order Summary */}
            <View style={[styles.card, cardShadow]}>
              <Text style={styles.cardTitle}>Order Summary</Text>
              <View style={styles.sumList}>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Subtotal</Text>
                  <Text style={styles.sumVal}>
                    {formatPence(subtotalPence)}
                  </Text>
                </View>
                {promoResult.valid ? (
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>
                      Promo ({promoResult.code})
                    </Text>
                    <Text
                      style={[styles.sumVal, {color: creamTheme.greenText}]}>
                      -{formatPence(promoResult.discountPence)}
                    </Text>
                  </View>
                ) : null}
                {orderType === 'delivery' ? (
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>Delivery Fee</Text>
                    <Text style={styles.sumVal}>
                      {deliveryFeePence === 0
                        ? 'FREE'
                        : formatPence(deliveryFeePence)}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>VAT (20% included)</Text>
                  <Text style={styles.sumVal}>
                    {formatPence(includedVatPence)}
                  </Text>
                </View>
                <View style={[styles.sumRow, styles.totalRow]}>
                  <View>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.pointsHint}>
                      Earn {Math.floor(totalPence / 100)} Watan Club reward points
                    </Text>
                  </View>
                  <Text style={styles.totalVal}>{formatPence(totalPence)}</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handlePay}
              disabled={loading}
              activeOpacity={0.9}>
              <GradientBox style={styles.payBtn}>
                {loading ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <View style={styles.payInner}>
                    <Text style={styles.payText}>
                      {Platform.OS === 'ios'
                        ? 'Pay securely with Apple Pay / Card'
                        : 'Pay securely with Google Pay / Card'}
                    </Text>
                    <ArrowRight size={17} color={colors.background} />
                    <View style={styles.gpayBadge}>
                      <Text style={styles.gpayText}>
                        {Platform.OS === 'ios' ? 'Pay' : 'G Pay'}
                      </Text>
                    </View>
                  </View>
                )}
              </GradientBox>
            </TouchableOpacity>

            <View style={styles.secureRow}>
              <Lock size={13} color={creamTheme.textMuted} />
              <Text style={styles.secureText}>
                256-bit encrypted secure checkout · Instant confirmation
              </Text>
            </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.background},
  flex: {flex: 1},
  creamBody: {
    flex: 1,
    backgroundColor: creamTheme.bg,
  },
  scroll: {
    paddingBottom: 32,
  },
  darkHeader: {
    backgroundColor: colors.background,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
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
  pageTitle: {
    color: colors.cream,
    fontSize: 24,
    fontFamily: fonts.bold,
    textAlign: 'center',
    marginTop: 8,
  },
  contentPad: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  toggleWrap: {
    flexDirection: 'row',
    backgroundColor: creamTheme.cardAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  toggleTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  toggleTabActive: {
    backgroundColor: creamTheme.gold,
  },
  toggleText: {
    color: creamTheme.textSecondary,
    fontSize: 11,
    fontFamily: fonts.semiBold,
    textAlign: 'center',
    flexShrink: 1,
  },
  toggleTextActive: {
    color: colors.cream,
    fontFamily: fonts.bold,
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    color: creamTheme.text,
    fontSize: 15.5,
    fontFamily: fonts.bold,
  },
  input: {
    minHeight: 46,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: creamTheme.text,
    fontSize: 14,
  },
  inputGap: {
    marginTop: 10,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    backgroundColor: creamTheme.greenBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusBannerErr: {
    backgroundColor: creamTheme.redBg,
  },
  statusText: {
    flex: 1,
    color: creamTheme.greenText,
    fontSize: 12,
    fontFamily: fonts.semiBold,
  },
  minOrderWarn: {
    color: creamTheme.redText,
    fontSize: 12.5,
    fontFamily: fonts.semiBold,
    marginTop: 8,
  },
  branchText: {
    color: creamTheme.goldDark,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  branchSub: {
    color: creamTheme.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  slotRow: {
    gap: 8,
  },
  slotChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    justifyContent: 'center',
  },
  slotChipActive: {
    backgroundColor: creamTheme.gold,
    borderColor: creamTheme.gold,
  },
  slotText: {
    color: creamTheme.text,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  slotTextActive: {
    color: colors.cream,
    fontFamily: fonts.bold,
  },
  promoRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  applyBtn: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: creamTheme.gold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyText: {
    color: creamTheme.goldDark,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  promoSuccess: {
    color: creamTheme.greenText,
    fontSize: 12.5,
    fontFamily: fonts.semiBold,
    marginTop: 8,
  },
  sumList: {
    marginTop: 10,
    gap: 8,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sumLabel: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
  },
  sumVal: {
    color: creamTheme.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  totalRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
  },
  totalLabel: {
    color: creamTheme.text,
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  pointsHint: {
    color: creamTheme.textMuted,
    fontSize: 11.5,
    marginTop: 2,
  },
  totalVal: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 19,
  },
  payBtn: {
    minHeight: 54,
    borderRadius: 14,
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginTop: 6,
  },
  payInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payText: {
    color: colors.background,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  gpayBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  gpayText: {
    color: '#1C1915',
    fontSize: 12,
    fontFamily: fonts.extraBold,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  secureText: {
    color: creamTheme.textMuted,
    fontSize: 12,
  },
  addressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addAddrPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addAddrPillText: {
    color: colors.background,
    fontSize: 12,
    fontFamily: fonts.bold,
  },
  savedAddrOption: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  savedAddrOptionActive: {
    borderColor: creamTheme.gold,
    borderWidth: 1.5,
    backgroundColor: creamTheme.goldPillBg,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: creamTheme.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: creamTheme.goldDark,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: creamTheme.goldDark,
  },
  addrLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 2,
  },
  addrLabelTitle: {
    color: creamTheme.text,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  defaultTag: {
    backgroundColor: creamTheme.greenBg,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  defaultTagText: {
    color: creamTheme.greenText,
    fontSize: 10,
    fontFamily: fonts.bold,
  },
  addrOptionText: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    lineHeight: 18,
  },
  editAddrBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    paddingHorizontal: 10,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: creamTheme.border,
    backgroundColor: creamTheme.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    borderColor: creamTheme.goldDark,
    backgroundColor: creamTheme.gold,
  },
  stepCircleDone: {
    borderColor: creamTheme.greenText,
    backgroundColor: creamTheme.greenBg,
  },
  stepNum: {
    fontSize: 11.5,
    fontFamily: fonts.bold,
    color: creamTheme.textMuted,
  },
  stepNumActive: {
    color: colors.background,
  },
  stepLabel: {
    fontSize: 12.5,
    fontFamily: fonts.medium,
    color: creamTheme.textMuted,
  },
  stepLabelActive: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
  },
  stepLine: {
    width: 36,
    height: 2,
    backgroundColor: creamTheme.border,
    marginHorizontal: 10,
  },
  stepLineActive: {
    backgroundColor: creamTheme.gold,
  },
  addrTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  addrPhoneText: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 3,
  },
  addrActionGroup: {
    marginTop: 12,
    gap: 8,
  },
  deliverHereBtn: {
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  deliverHereText: {
    color: colors.background,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  editAddressOutlineBtn: {
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: creamTheme.border,
    backgroundColor: creamTheme.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editAddressOutlineText: {
    color: creamTheme.text,
    fontSize: 13,
    fontFamily: fonts.semiBold,
  },
  addNewAddrBottomBtn: {
    marginTop: 8,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: creamTheme.gold,
    backgroundColor: creamTheme.goldPillBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  addNewAddrBottomText: {
    color: creamTheme.goldDark,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  emptyAddrBox: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyAddrTitle: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  emptyAddrSub: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
  },
  deliveringBanner: {
    backgroundColor: creamTheme.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: creamTheme.gold,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deliveringTitle: {
    color: creamTheme.text,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  deliveringSub: {
    color: creamTheme.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  changeAddrLink: {
    color: creamTheme.goldDark,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldLabel: {
    color: creamTheme.textSecondary,
    fontSize: 12,
    fontFamily: fonts.semiBold,
    marginBottom: 5,
  },
  reqStar: {
    color: creamTheme.redText,
  },
});
