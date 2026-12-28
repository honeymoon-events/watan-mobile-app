import React from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Check, ChevronDown, X} from 'lucide-react-native';
import {colors, creamTheme, fonts} from '../theme/colors';

export default function SearchableDropdown({
  label,
  options = [],
  selectedValue,
  onSelect,
  placeholder = 'Select an option',
  leftIcon = null,
  searchable = true,
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const selectedItem = options.find(o => o.value === selectedValue);
  const filtered = searchable
    ? options.filter(o =>
        o.label.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : options;

  return (
    <View>
      <TouchableOpacity
        style={styles.trigger}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}>
        <View style={styles.triggerLeft}>
          {leftIcon}
          <Text
            style={[
              styles.triggerText,
              !selectedItem && styles.placeholderText,
            ]}>
            {selectedItem ? selectedItem.label : placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={colors.gold} />
      </TouchableOpacity>

      {open ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{label || 'Select'}</Text>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  style={styles.closeBtn}>
                  <X size={20} color={creamTheme.text} />
                </TouchableOpacity>
              </View>

              {searchable ? (
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search..."
                  placeholderTextColor={creamTheme.textMuted}
                  style={styles.searchInput}
                />
              ) : null}

              <FlatList
                data={filtered}
                keyExtractor={item => item.value}
                removeClippedSubviews={false}
                renderItem={({item}) => {
                  const isSelected = item.value === selectedValue;
                  return (
                    <TouchableOpacity
                      style={[styles.row, isSelected && styles.rowSelected]}
                      onPress={() => {
                        onSelect(item.value);
                        setOpen(false);
                        setQuery('');
                      }}>
                      {!searchable ? (
                        <View
                          style={[
                            styles.radio,
                            isSelected && styles.radioSelected,
                          ]}>
                          {isSelected ? <View style={styles.radioDot} /> : null}
                        </View>
                      ) : null}
                      <View style={styles.flex}>
                        <Text style={styles.rowLabel}>{item.label}</Text>
                        {item.subtitle ? (
                          <Text style={styles.rowSub}>{item.subtitle}</Text>
                        ) : null}
                      </View>
                      {searchable && isSelected ? (
                        <Check size={18} color={creamTheme.goldDark} />
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  trigger: {
    minHeight: 46,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  triggerText: {
    color: colors.cream,
    fontSize: 14.5,
    fontFamily: fonts.regular,
  },
  placeholderText: {
    color: colors.textMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 13, 11, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: creamTheme.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: creamTheme.border,
    maxHeight: '70%',
    padding: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    height: 46,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: creamTheme.text,
    fontFamily: fonts.regular,
    marginBottom: 10,
  },
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 4,
  },
  rowSelected: {
    backgroundColor: creamTheme.goldPillBg,
    borderWidth: 1,
    borderColor: creamTheme.gold,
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
  radioSelected: {
    borderColor: creamTheme.goldDark,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: creamTheme.goldDark,
  },
  rowLabel: {
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.semiBold,
  },
  rowSub: {
    color: creamTheme.textMuted,
    fontSize: 12,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
});
