import React, {useEffect, useMemo, useState} from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {ArrowRight, Minus, Plus, X} from 'lucide-react-native';
import GradientBox from '../../components/GradientBox';
import {formatPence} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {colors, creamTheme, fonts} from '../../theme/colors';

export default function ItemCustomisationModal({
  visible,
  item,
  onClose,
  onAddToBasket,
}) {
  const [selectedByGroup, setSelectedByGroup] = useState({});
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  useEffect(() => {
    if (!visible || !item) {
      return;
    }
    const defaults = {};
    (item.modifierGroups || []).forEach(group => {
      if (group.required && group.options.length > 0) {
        defaults[group.id] = [group.options[0].id];
      } else {
        defaults[group.id] = [];
      }
    });
    setSelectedByGroup(defaults);
    setNotes('');
    setQuantity(1);
  }, [visible, item]);

  const unitPricePence = useMemo(() => {
    if (!item) {
      return 0;
    }
    let total = item.pricePence;
    (item.modifierGroups || []).forEach(group => {
      const chosenIds = selectedByGroup[group.id] || [];
      group.options.forEach(opt => {
        if (chosenIds.includes(opt.id)) {
          total += opt.priceDeltaPence || 0;
        }
      });
    });
    return total;
  }, [item, selectedByGroup]);

  if (!visible || !item) {
    return null;
  }

  function toggleOption(group, optionId) {
    setSelectedByGroup(prev => {
      const current = prev[group.id] || [];
      if (group.multiSelect) {
        const exists = current.includes(optionId);
        return {
          ...prev,
          [group.id]: exists
            ? current.filter(id => id !== optionId)
            : [...current, optionId],
        };
      }
      return {...prev, [group.id]: [optionId]};
    });
  }

  function handleConfirm() {
    const selectedModifiers = [];
    (item.modifierGroups || []).forEach(group => {
      const chosenIds = selectedByGroup[group.id] || [];
      group.options.forEach(opt => {
        if (chosenIds.includes(opt.id)) {
          selectedModifiers.push({
            groupId: group.id,
            optionId: opt.id,
            label: opt.label,
            priceDeltaPence: opt.priceDeltaPence || 0,
          });
        }
      });
    });

    onAddToBasket({
      menuItemId: item.id,
      name: item.name,
      unitPricePence,
      quantity,
      selectedModifiers,
      notes: notes.trim(),
      image: item.image,
    });
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.8}>
            <X size={20} color={creamTheme.text} />
          </TouchableOpacity>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Image
              source={{uri: item.image}}
              style={styles.hero}
              resizeMode="cover"
              fadeDuration={0}
            />

            <Text style={styles.title}>{item.name}</Text>
            <Text style={styles.desc}>{item.description}</Text>

            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>✓ 100% Halal</Text>
              </View>
              {item.isVeg ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>🌱 Vegetarian</Text>
                </View>
              ) : null}
              {item.isHot ? (
                <View style={[styles.badge, styles.hotBadge]}>
                  <Text style={styles.hotBadgeText}>🌶️ Hot</Text>
                </View>
              ) : null}
              {(item.allergens || []).map(al => {
                const lower = String(al).toLowerCase();
                const sym = lower.includes('dairy')
                  ? '🥛'
                  : lower.includes('nut')
                    ? '🥜'
                    : lower.includes('gluten') || lower.includes('wheat')
                      ? '🌾'
                      : lower.includes('fish') || lower.includes('crust')
                        ? '🐟'
                        : '⚠️';
                return (
                  <View key={al} style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {sym} Contains {al}
                    </Text>
                  </View>
                );
              })}
            </View>

            {(item.modifierGroups || []).map(group => {
              const chosenIds = selectedByGroup[group.id] || [];
              return (
                <View key={group.id} style={styles.groupBlock}>
                  <View style={styles.groupHeader}>
                    <Text style={styles.groupTitle}>{group.title}</Text>
                    {group.required ? (
                      <View style={styles.reqPill}>
                        <Text style={styles.reqText}>Required</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.optionList}>
                    {group.options.map((opt, idx) => {
                      const active = chosenIds.includes(opt.id);
                      const priceLabel =
                        opt.priceDeltaPence > 0
                          ? `+${formatPence(opt.priceDeltaPence)}`
                          : group.id === 'portion'
                          ? formatPence(item.pricePence)
                          : 'Included';
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.optionRow,
                            idx > 0 && styles.optionDivider,
                            active && styles.optionActive,
                          ]}
                          onPress={() => toggleOption(group, opt.id)}
                          activeOpacity={0.8}>
                          <View
                            style={[
                              styles.radio,
                              active && styles.radioActive,
                            ]}>
                            {active ? <View style={styles.radioDot} /> : null}
                          </View>
                          <Text style={styles.optionLabel}>{opt.label}</Text>
                          <Text style={styles.optionPrice}>{priceLabel}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            <View style={styles.notesHeader}>
              <Text style={styles.groupTitle}>
                Special instructions or allergy notes
              </Text>
              <Text style={styles.optionalText}>Optional</Text>
            </View>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. No coriander, extra ginger, allergy notes..."
              placeholderTextColor={creamTheme.textMuted}
              multiline
              style={styles.notesInput}
            />
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setQuantity(q => Math.max(1, q - 1))}>
                <Minus size={16} color={creamTheme.text} />
              </TouchableOpacity>
              <Text style={styles.stepValue}>{quantity}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setQuantity(q => q + 1)}>
                <Plus size={16} color={creamTheme.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.flex}
              onPress={handleConfirm}
              activeOpacity={0.9}>
              <GradientBox style={styles.addBtn}>
                <Text style={styles.addBtnText}>
                  {appConfig.pages?.customise?.primaryCta || 'Add to Basket'} ·{' '}
                  {formatPence(unitPricePence * quantity)}
                </Text>
                <ArrowRight size={17} color={colors.background} />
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
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: creamTheme.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: creamTheme.gold,
    alignSelf: 'center',
    marginTop: 10,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {flexGrow: 0},
  scrollContent: {
    padding: 18,
    paddingTop: 16,
    paddingBottom: 24,
  },
  hero: {
    width: '100%',
    height: 190,
    borderRadius: 16,
    backgroundColor: creamTheme.cardAlt,
    marginBottom: 14,
  },
  title: {
    color: creamTheme.text,
    fontSize: 22,
    fontFamily: fonts.bold,
  },
  desc: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  badge: {
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: creamTheme.textSecondary,
    fontSize: 11.5,
    fontFamily: fonts.semiBold,
  },
  hotBadge: {
    backgroundColor: creamTheme.redBg,
    borderColor: 'rgba(197, 48, 48, 0.25)',
  },
  hotBadgeText: {
    color: creamTheme.redText,
    fontSize: 11.5,
    fontFamily: fonts.bold,
  },
  groupBlock: {
    marginBottom: 18,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  groupTitle: {
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  reqPill: {
    backgroundColor: creamTheme.goldPillBg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  reqText: {
    color: creamTheme.goldPillText,
    fontSize: 11,
    fontFamily: fonts.bold,
  },
  optionList: {
    backgroundColor: creamTheme.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    overflow: 'hidden',
  },
  optionRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  optionDivider: {
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
  },
  optionActive: {
    backgroundColor: creamTheme.goldPillBg,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: creamTheme.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: creamTheme.gold,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: creamTheme.gold,
  },
  optionLabel: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
  optionPrice: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionalText: {
    color: creamTheme.textMuted,
    fontSize: 12,
  },
  notesInput: {
    minHeight: 74,
    backgroundColor: creamTheme.card,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 12,
    padding: 12,
    color: creamTheme.text,
    textAlignVertical: 'top',
    fontSize: 13.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
    backgroundColor: creamTheme.card,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 6,
  },
  stepBtn: {
    width: 38,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    color: creamTheme.text,
    fontFamily: fonts.bold,
    fontSize: 15,
    minWidth: 24,
    textAlign: 'center',
  },
  addBtn: {
    minHeight: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  addBtnText: {
    color: colors.background,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
});
