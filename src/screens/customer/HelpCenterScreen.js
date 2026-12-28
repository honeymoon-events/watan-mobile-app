import React, {useEffect, useState} from 'react';
import {
  Linking,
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
  ArrowRight,
  ChevronRight,
  Clock,
  Headphones,
  HelpCircle,
  Mail,
  MessageCircle,
  Phone,
  ShoppingBag,
  User,
  Wallet,
} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {getBranchById} from '../../data/locations';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

function renderFaqIcon(id) {
  switch (id) {
    case 'payments':
      return <Wallet size={17} color={creamTheme.goldDark} />;
    case 'account':
      return <User size={17} color={creamTheme.goldDark} />;
    default:
      return <ShoppingBag size={17} color={creamTheme.goldDark} />;
  }
}

export default function HelpCenterScreen({navigation}) {
  const insets = useSafeAreaInsets();
  const selectedBranchId = useSelector(state => state.cart.selectedBranchId);
  const branch = getBranchById(selectedBranchId);
  const [config, setConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => {
    return subscribeAppConfig(setConfig);
  }, []);

  const phoneDisplay = branch?.phone || config.supportPhone;
  const phoneHref = branch?.phoneHref || config.supportPhoneHref;

  return (
    <View style={styles.safe}>
      <View style={[styles.header, {paddingTop: insets.top + 8}]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}>
          <ArrowLeft size={20} color={creamTheme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {config.pages?.helpCenter?.headerTitle || 'Help Center'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Hero Banner (matches reference Help Center) */}
        <LinearGradient
          colors={['#120F0A', '#2B2214', '#B8892B']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.heroBanner}>
          <Headphones size={40} color={colors.cream} />
          <Text style={styles.heroTitle}>We're Here to Help!</Text>
          <Text style={styles.heroSub}>
            {config.pages?.helpCenter?.headerSubtitle ||
              'Get in touch with our Watan London support team'}
          </Text>
        </LinearGradient>

        {/* Contact Us */}
        <Text style={styles.sectionTitle}>Contact Us</Text>

        <TouchableOpacity
          style={[styles.contactCard, cardShadow]}
          onPress={() => Linking.openURL(phoneHref).catch(() => {})}
          activeOpacity={0.85}>
          <View style={[styles.iconCircle, styles.circleGold]}>
            <Phone size={18} color={creamTheme.goldDark} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.contactTitle}>Phone Support</Text>
            <Text style={styles.contactSub}>{phoneDisplay}</Text>
          </View>
          <ChevronRight size={18} color={creamTheme.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.contactCard, cardShadow]}
          onPress={() =>
            Linking.openURL(
              `mailto:${config.supportEmail}?subject=Watan%20App%20Support`,
            ).catch(() => {})
          }
          activeOpacity={0.85}>
          <View style={[styles.iconCircle, styles.circleGold]}>
            <Mail size={18} color={creamTheme.goldDark} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.contactTitle}>Email Support</Text>
            <Text style={styles.contactSub}>{config.supportEmail}</Text>
          </View>
          <ChevronRight size={18} color={creamTheme.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.contactCard, cardShadow]}
          onPress={() =>
            Linking.openURL(
              `https://wa.me/${config.whatsappNumber}?text=Hello%20Watan%20Restaurant%20Support`,
            ).catch(() => {})
          }
          activeOpacity={0.85}>
          <View style={[styles.iconCircle, styles.circleGold]}>
            <MessageCircle size={18} color={creamTheme.goldDark} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.contactTitle}>WhatsApp</Text>
            <Text style={styles.contactSub}>Chat with us</Text>
          </View>
          <ChevronRight size={18} color={creamTheme.textMuted} />
        </TouchableOpacity>

        {/* Quick Help */}
        <Text style={[styles.sectionTitle, styles.sectionGap]}>Quick Help</Text>

        <TouchableOpacity
          style={styles.faqBanner}
          onPress={() => navigation.navigate('Faq', {categoryId: 'all'})}
          activeOpacity={0.9}>
          <View style={styles.faqBannerLeft}>
            <HelpCircle size={18} color={colors.gold} />
            <Text style={styles.faqBannerText}>View All FAQs</Text>
          </View>
          <ArrowRight size={18} color={colors.gold} />
        </TouchableOpacity>

        {(config.faqs || DEFAULT_APP_CONFIG.faqs).map(group => (
          <TouchableOpacity
            key={group.id}
            style={[styles.faqCard, cardShadow]}
            onPress={() => navigation.navigate('Faq', {categoryId: group.id})}
            activeOpacity={0.85}>
            <View style={styles.faqHeaderRow}>
              <View style={[styles.iconCircle, styles.circleGold]}>
                {renderFaqIcon(group.id)}
              </View>
              <Text style={styles.faqGroupTitle}>{group.category}</Text>
              <ChevronRight size={18} color={creamTheme.textMuted} />
            </View>
            {(group.items || []).map((entry, i) => (
              <Text key={`${group.id}-${i}`} style={styles.faqItem}>
                • {typeof entry === 'string' ? entry : entry.q}
              </Text>
            ))}
          </TouchableOpacity>
        ))}

        {/* Support Hours */}
        <Text style={[styles.sectionTitle, styles.sectionGap]}>
          Support Hours
        </Text>
        <View style={[styles.hoursCard, cardShadow]}>
          <View style={styles.hoursRow}>
            <View style={[styles.hoursDot, styles.circleGold]}>
              <Clock size={14} color={creamTheme.goldDark} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.hoursDay}>Monday – Friday</Text>
              <Text style={styles.hoursTime}>
                {config.supportHoursWeekday}
              </Text>
            </View>
          </View>
          <View style={styles.hoursDivider} />
          <View style={styles.hoursRow}>
            <View style={[styles.hoursDot, styles.circleGold]}>
              <Clock size={14} color={creamTheme.goldDark} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.hoursDay}>Saturday – Sunday</Text>
              <Text style={styles.hoursTime}>
                {config.supportHoursWeekend}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: creamTheme.bg},
  flex: {flex: 1},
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
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  heroTitle: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
    marginTop: 12,
  },
  heroSub: {
    color: 'rgba(247, 245, 240, 0.85)',
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 4,
    textAlign: 'center',
  },
  sectionTitle: {
    color: creamTheme.text,
    fontSize: 17,
    fontFamily: fonts.bold,
    marginBottom: 10,
  },
  sectionGap: {
    marginTop: 14,
  },
  contactCard: {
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
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleGreen: {backgroundColor: '#DCFCE7'},
  circleBlue: {backgroundColor: '#DBEAFE'},
  circleGold: {backgroundColor: '#FAF3E3'},
  circleAmber: {backgroundColor: '#FEF3C7'},
  contactTitle: {
    color: creamTheme.text,
    fontSize: 14.5,
    fontFamily: fonts.bold,
  },
  contactSub: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  faqBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  faqBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  faqBannerText: {
    color: colors.cream,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  faqCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderLeftWidth: 4,
    borderLeftColor: creamTheme.gold,
    padding: 15,
    marginBottom: 12,
  },
  faqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  faqGroupTitle: {
    flex: 1,
    color: creamTheme.text,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  faqItem: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    fontFamily: fonts.regular,
    lineHeight: 22,
    marginLeft: 4,
  },
  hoursCard: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 15,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hoursDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hoursDay: {
    color: creamTheme.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  hoursTime: {
    color: creamTheme.textSecondary,
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  hoursDivider: {
    height: 1,
    backgroundColor: creamTheme.border,
    marginVertical: 12,
  },
});
