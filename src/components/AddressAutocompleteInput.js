import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {MapPin, Search, X} from 'lucide-react-native';
import {
  getPlaceAddressDetails,
  searchUkAddresses,
} from '../services/googlePlacesService';
import {creamTheme, fonts} from '../theme/colors';

export default function AddressAutocompleteInput({
  placeholder = 'Search UK street, building or postcode...',
  onSelectAddress,
  style,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [errorText, setErrorText] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleChange(text) {
    setQuery(text);
    setErrorText('');
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (text.trim().length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      try {
        const list = await searchUkAddresses(text);
        setResults(list);
      } catch (err) {
        setResults([]);
        setErrorText(err?.message || 'Unable to search addresses right now.');
      } finally {
        setLoading(false);
      }
    }, 320);
  }

  async function handleSelect(prediction) {
    setResolving(true);
    setErrorText('');
    try {
      const details = await getPlaceAddressDetails(prediction.place_id);
      if (details) {
        setQuery(prediction.description || details.formattedAddress || '');
        setResults([]);
        onSelectAddress?.(details);
      }
    } catch {
      setErrorText('Could not load address details.');
    } finally {
      setResolving(false);
    }
  }

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.inputRow}>
        <Search size={16} color={creamTheme.goldDark} />
        <TextInput
          value={query}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor={creamTheme.textMuted}
          selectionColor={creamTheme.goldDark}
          style={styles.input}
          autoCorrect={false}
        />
        {loading || resolving ? (
          <ActivityIndicator size="small" color={creamTheme.goldDark} />
        ) : query ? (
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              setResults([]);
              setErrorText('');
            }}>
            <X size={16} color={creamTheme.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

      {results.length > 0 ? (
        <View style={styles.dropdown}>
          {results.slice(0, 5).map((item, idx) => (
            <TouchableOpacity
              key={item.place_id || String(idx)}
              style={[
                styles.optionRow,
                idx === Math.min(results.length, 5) - 1 && styles.optionRowLast,
              ]}
              onPress={() => handleSelect(item)}
              activeOpacity={0.8}>
              <MapPin size={15} color={creamTheme.goldDark} />
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionMain} numberOfLines={1}>
                  {item.structured_formatting?.main_text || item.description}
                </Text>
                {item.structured_formatting?.secondary_text ? (
                  <Text style={styles.optionSub} numberOfLines={1}>
                    {item.structured_formatting.secondary_text}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: creamTheme.card,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(184, 137, 43, 0.45)',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: creamTheme.text,
    paddingVertical: 10,
  },
  errorText: {
    marginTop: 5,
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: creamTheme.redText,
  },
  dropdown: {
    marginTop: 6,
    backgroundColor: creamTheme.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: creamTheme.border,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: creamTheme.border,
  },
  optionRowLast: {
    borderBottomWidth: 0,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionMain: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: creamTheme.text,
  },
  optionSub: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: creamTheme.textSecondary,
    marginTop: 1,
  },
});
