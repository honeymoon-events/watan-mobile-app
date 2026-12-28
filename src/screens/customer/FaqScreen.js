import React, {useEffect, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  HelpCircle,
} from 'lucide-react-native';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

function normalizeFaqItem(entry) {
  if (entry && typeof entry === 'object') {
    return {
      q: entry.q || entry.question || '',
      a:
        entry.a ||
        entry.answer ||
        'Please contact our support team for more details about this question.',
    };
  }
  return {
    q: String(entry || ''),
    a: 'Please contact our London support team via Phone, Email, or WhatsApp in the Help Center.',
  };
}

export default function FaqScreen({navigation, route}) {
  const insets = useSafeAreaInsets();
  const focusCategory = route?.params?.categoryId || 'all';
  const [config, setConfig] = useState(DEFAULT_APP_CONFIG);
  const [expandedKey, setExpandedKey] = useState('orders-0');

  useEffect(() => {
    return subscribeAppConfig(setConfig);
  }, []);

  const groups = (config.faqs || DEFAULT_APP_CONFIG.faqs).filter(
    g => focusCategory === 'all' || g.id === focusCategory,
  );

  return (
    <View style={styles.safe}>
      <View style={[styles.header, {paddingTop: insets.top + 8}]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}>
          <ArrowLeft size={20} color={creamTheme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>FAQs</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#120F0A', '#2B2214', '#B8892B']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.heroBanner}>
          <HelpCircle size={38} color={colors.cream} />
          <Text style={styles.heroTitle}>
            {config.pages?.faq?.headerTitle || 'Frequently Asked Questions'}
          </Text>
          <Text style={styles.heroSub}>
            {config.pages?.faq?.headerSubtitle ||
              'Tap any question below to view the answer'}
          </Text>
        </LinearGradient>

        {groups.map(group => (
          <View key={group.id} style={styles.groupBlock}>
            <Text style={styles.groupHeading}>{group.category}</Text>
            {(group.items || []).map((raw, idx) => {
              const item = normalizeFaqItem(raw);
              const key = `${group.id}-${idx}`;
              const open = expandedKey === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.faqCard, cardShadow, open && styles.faqOpen]}
                  onPress={() => setExpandedKey(open ? null : key)}
                  activeOpacity={0.85}>
                  <View style={styles.qRow}>
                    <Text style={styles.qText}>{item.q}</Text>
                    {open ? (
                      <ChevronUp size={18} color={creamTheme.goldDark} />
                    ) : (
                      <ChevronDown size={18} color={creamTheme.textMuted} />
                    )}
                  </View>
                  {open ? <Text style={styles.aText}>{item.a}</Text> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: creamTheme.card,
    borderBottomWidth: 1,
    borderBottomColor: creamTheme.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: creamTheme.text,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  headerSpacer: {width: 38},
  body: {flex: 1},
  scroll: {padding: 16, paddingBottom: 42},
  heroBanner: {
    borderRadius: 20,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 18,
  },
  heroTitle: {
    color: colors.cream,
    fontSize: 20,
    fontFamily: fonts.bold,
    marginTop: 10,
    textAlign: 'center',
  },
  heroSub: {
    color: 'rgba(247, 245, 240, 0.84)',
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 4,
    textAlign: 'center',
  },
  groupBlock: {
    marginBottom: 18,
  },
  groupHeading: {
    color: creamTheme.goldDark,
    fontSize: 13,
    fontFamily: fonts.bold,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 4,
  },
  faqCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 15,
    marginBottom: 10,
  },
  faqOpen: {
    borderColor: creamTheme.gold,
    borderLeftWidth: 3.5,
    borderLeftColor: creamTheme.goldDark,
  },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  qText: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.semiBold,
    lineHeight: 20,
  },
  aText: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    fontFamily: fonts.regular,
    lineHeight: 21,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: creamTheme.border,
  },
});
