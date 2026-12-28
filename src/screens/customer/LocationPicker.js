import React, {useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {ArrowRight, Phone, Search} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import CustomDialog from '../../components/CustomDialog';
import GradientBox from '../../components/GradientBox';
import LuxuryHeader from '../../components/LuxuryHeader';
import WatanLogo from '../../components/WatanLogo';
import {getBranchById, isBranchOpenNow, locations} from '../../data/locations';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {
  applyAdminLocationOverrides,
  buildLiveLocationsList,
  subscribeLiveLocations,
} from '../../services/dietaryConfig';
import {setPreferredBranch} from '../../store/authSlice';
import {clearCart, setSelectedBranch} from '../../store/cartSlice';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

export default function LocationPicker({navigation}) {
  const dispatch = useDispatch();
  const {items, selectedBranchId, hasSelectedLocation} = useSelector(
    state => state.cart,
  );
  const [query, setQuery] = useState('');
  const [pendingBranch, setPendingBranch] = useState(null);
  const [locationOverrides, setLocationOverrides] = useState({});
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => {
    return subscribeLiveLocations(setLocationOverrides);
  }, []);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const locPage = appConfig.pages?.locations || {};

  const liveLocations = useMemo(
    () => buildLiveLocationsList(locations, locationOverrides),
    [locationOverrides],
  );

  const selectedBranch = useMemo(() => {
    const found = liveLocations.find(b => b.id === selectedBranchId);
    return (
      found ||
      liveLocations[0] ||
      applyAdminLocationOverrides(
        getBranchById(selectedBranchId),
        locationOverrides,
      )
    );
  }, [liveLocations, selectedBranchId, locationOverrides]);

  useEffect(() => {
    if (
      liveLocations.length > 0 &&
      !liveLocations.some(b => b.id === selectedBranchId)
    ) {
      dispatch(setSelectedBranch(liveLocations[0].id));
      dispatch(setPreferredBranch(liveLocations[0].id));
    }
  }, [dispatch, liveLocations, selectedBranchId]);

  const filteredBranches = useMemo(() => {
    if (hasSelectedLocation && liveLocations.some(b => b.id === selectedBranchId)) {
      return [selectedBranch];
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      return liveLocations;
    }
    return liveLocations.filter(
      b =>
        b.name.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        b.postcode.toLowerCase().includes(q) ||
        b.deliveryPostcodePrefixes.some(p => p.toLowerCase().includes(q)),
    );
  }, [hasSelectedLocation, liveLocations, query, selectedBranch, selectedBranchId]);

  function finishSelection(branchId) {
    dispatch(setSelectedBranch(branchId));
    dispatch(setPreferredBranch(branchId));
    if (hasSelectedLocation && navigation?.navigate) {
      navigation.navigate('Menu');
    }
  }

  function handleSelectBranch(branch) {
    if (hasSelectedLocation && branch.id === selectedBranchId) {
      navigation.navigate('Menu');
      return;
    }
    if (items.length > 0 && branch.id !== selectedBranchId) {
      setPendingBranch(branch);
      return;
    }
    finishSelection(branch.id);
  }

  function confirmSwitchBranch() {
    if (!pendingBranch) {
      return;
    }
    dispatch(clearCart());
    const targetId = pendingBranch.id;
    setPendingBranch(null);
    finishSelection(targetId);
  }

  return (
    <View style={styles.safe}>
      {/* Clean Obsidian Luxury Header */}
      <LuxuryHeader style={styles.darkHeader}>
        <WatanLogo compact />
        <Text style={styles.eyebrow}>
          {hasSelectedLocation
            ? 'SELECTED RESTAURANT'
            : locPage.headerSubtitle || '4 LONDON LOCATIONS'}
        </Text>
        <Text style={styles.title}>
          {hasSelectedLocation ? (
            selectedBranch.name
          ) : locPage.headerTitle ? (
            locPage.headerTitle
          ) : (
            <>
              Choose your <Text style={styles.titleItalic}>restaurant.</Text>
            </>
          )}
        </Text>

        {!hasSelectedLocation ? (
          <View style={styles.searchBox}>
            <Search size={17} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by area or postcode (e.g. UB1, IG1)..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>
        ) : null}
      </LuxuryHeader>

      {/* Warm Cream + White Cards */}
      <FlatList
        style={styles.creamBody}
        data={filteredBranches}
        keyExtractor={item => item.id}
        removeClippedSubviews={false}
        contentContainerStyle={styles.listContent}
        renderItem={({item}) => {
          const paused = Boolean(item.isClosedOverride);
          const open = !paused && isBranchOpenNow(item);
          const active = hasSelectedLocation && item.id === selectedBranchId;
          return (
            <View
              style={[
                styles.card,
                cardShadow,
                active && styles.cardActive,
                paused && {opacity: 0.72},
              ]}>
              <View style={styles.cardTop}>
                <View style={styles.flex}>
                  <Text style={styles.branchName}>{item.name}</Text>
                  <Text style={styles.address}>{item.address}</Text>

                  <View style={styles.statusRow}>
                    <View
                      style={[styles.statusPill, !open && styles.closedPill]}>
                      <View
                        style={[
                          styles.dot,
                          !open && {backgroundColor: creamTheme.redText},
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          !open && {color: creamTheme.redText},
                        ]}>
                        {paused ? 'Paused' : open ? 'Open now' : 'Closed'}
                      </Text>
                    </View>
                    <Text style={styles.hoursText}>{item.hoursLabel}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => handleSelectBranch(item)}
                  disabled={paused}
                  activeOpacity={0.9}>
                  <GradientBox
                    style={[styles.orderBtn, paused && {opacity: 0.45}]}>
                    <Text style={styles.orderBtnText}>
                      {paused ? 'Paused' : active ? 'Selected' : 'Order'}
                    </Text>
                    {!paused && (
                      <ArrowRight size={15} color={colors.background} />
                    )}
                  </GradientBox>
                </TouchableOpacity>
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.metaText}>
                  Collection ~{item.collectionMins}m · Delivery ~
                  {item.deliveryMins}m · min £{(item.minOrderPence / 100).toFixed(0)}
                </Text>
                <TouchableOpacity
                  style={styles.phoneBtn}
                  onPress={() => Linking.openURL(item.phoneHref)}>
                  <Phone size={13} color={creamTheme.goldDark} />
                  <Text style={styles.phoneText}>{item.phone}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      <CustomDialog
        visible={Boolean(pendingBranch)}
        title="Switch Branch?"
        message={`Switching to ${pendingBranch?.name} will clear your current basket items. Continue?`}
        showCancel
        confirmLabel="Switch & Clear"
        onClose={() => setPendingBranch(null)}
        onConfirm={confirmSwitchBranch}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.background},
  flex: {flex: 1},
  darkHeader: {
    backgroundColor: colors.background,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 16,
    alignItems: 'center',
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 10.5,
    fontFamily: fonts.bold,
    letterSpacing: 2.2,
    marginTop: 10,
  },
  title: {
    color: colors.cream,
    fontSize: 24,
    fontFamily: fonts.bold,
    marginTop: 3,
    marginBottom: 12,
  },
  titleItalic: {
    color: colors.gold,
    fontFamily: fonts.boldItalic,
  },
  searchBox: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontSize: 13.5,
    minHeight: 42,
  },
  creamBody: {
    flex: 1,
    backgroundColor: creamTheme.bg,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 16,
    marginBottom: 12,
  },
  cardActive: {
    borderColor: creamTheme.gold,
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  branchName: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  address: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    marginTop: 3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: creamTheme.greenBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  closedPill: {
    backgroundColor: creamTheme.redBg,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: creamTheme.greenText,
  },
  statusText: {
    color: creamTheme.greenText,
    fontSize: 11.5,
    fontFamily: fonts.bold,
  },
  hoursText: {
    color: creamTheme.textMuted,
    fontSize: 12,
  },
  orderBtn: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orderBtnText: {
    color: colors.background,
    fontSize: 13.5,
    fontFamily: fonts.bold,
  },
  cardBottom: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    color: creamTheme.textMuted,
    fontSize: 12,
  },
  phoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  phoneText: {
    color: creamTheme.goldDark,
    fontSize: 12.5,
    fontFamily: fonts.bold,
  },
});
