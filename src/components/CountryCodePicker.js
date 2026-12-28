import React, {useMemo, useState} from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Check, ChevronDown, Search, X} from 'lucide-react-native';
import {COUNTRY_CODES, DEFAULT_COUNTRY} from '../data/countryCodes';
import {colors, fonts} from '../theme/colors';

export default function CountryCodePicker({
  selectedCountry = DEFAULT_COUNTRY,
  onSelect,
  style,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return COUNTRY_CODES;
    }
    return COUNTRY_CODES.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <>
      <TouchableOpacity
        style={[styles.trigger, style]}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        activeOpacity={0.8}>
        <Text style={styles.flag}>{selectedCountry.flag}</Text>
        <Text style={styles.dialCode}>{selectedCountry.dialCode}</Text>
        <ChevronDown size={14} color={colors.gold} />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Country Code</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setOpen(false)}>
                <X size={18} color={colors.cream} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <Search size={16} color={colors.gold} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search country or dial code (+44, +91...)"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                autoCorrect={false}
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <X size={15} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={filtered}
              keyExtractor={item => `${item.code}-${item.dialCode}`}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={({item}) => {
                const isSelected =
                  item.code === selectedCountry.code &&
                  item.dialCode === selectedCountry.dialCode;
                return (
                  <TouchableOpacity
                    style={[
                      styles.optionRow,
                      isSelected && styles.optionRowActive,
                    ]}
                    onPress={() => {
                      onSelect?.(item);
                      setOpen(false);
                    }}
                    activeOpacity={0.8}>
                    <Text style={styles.optionFlag}>{item.flag}</Text>
                    <View style={styles.optionInfo}>
                      <Text style={styles.optionName}>{item.name}</Text>
                      <Text style={styles.optionDial}>{item.dialCode}</Text>
                    </View>
                    {isSelected ? (
                      <Check size={17} color={colors.gold} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No matching country found.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  flag: {
    fontSize: 16,
  },
  dialCode: {
    color: colors.cream,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '80%',
    padding: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.cream,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    paddingVertical: 10,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(46, 42, 34, 0.6)',
  },
  optionRowActive: {
    backgroundColor: 'rgba(212, 178, 117, 0.14)',
  },
  optionFlag: {
    fontSize: 20,
  },
  optionInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionName: {
    color: colors.cream,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  optionDial: {
    color: colors.gold,
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
  },
});

