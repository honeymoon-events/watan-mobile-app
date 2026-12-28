import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {ArrowLeft, ShieldCheck} from 'lucide-react-native';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {cardShadow, colors, creamTheme, fonts} from '../../theme/colors';

export default function PrivacyPolicyScreen({navigation}) {
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => {
    return subscribeAppConfig(setConfig);
  }, []);

  const sections =
    Array.isArray(config.privacySections) && config.privacySections.length > 0
      ? config.privacySections
      : DEFAULT_APP_CONFIG.privacySections;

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
          {config.pages?.privacy?.headerTitle || 'Privacy Policy'}
        </Text>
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
          <ShieldCheck size={38} color={colors.cream} />
          <Text style={styles.heroTitle}>
            {config.pages?.privacy?.headerSubtitle || 'Your Privacy Matters'}
          </Text>
          <Text style={styles.heroSub}>
            Last Updated: {config.privacyUpdated || 'December 2026'}
          </Text>
        </LinearGradient>

        {sections.map((section, idx) => (
          <View key={`priv-${idx}`} style={[styles.card, cardShadow]}>
            <Text style={styles.sectionHeading}>{section.title}</Text>
            {section.body ? (
              <Text style={styles.paragraph}>{section.body}</Text>
            ) : null}
            {Array.isArray(section.bullets)
              ? section.bullets.map((b, bi) => (
                  <Text key={`priv-b-${bi}`} style={styles.bullet}>
                    • {b}
                  </Text>
                ))
              : null}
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
    fontSize: 21,
    fontFamily: fonts.bold,
    marginTop: 10,
  },
  heroSub: {
    color: 'rgba(247, 245, 240, 0.84)',
    fontSize: 12.5,
    fontFamily: fonts.regular,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: creamTheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: creamTheme.border,
    borderLeftWidth: 3.5,
    borderLeftColor: creamTheme.gold,
    padding: 16,
    marginBottom: 12,
  },
  sectionHeading: {
    color: creamTheme.goldDark,
    fontSize: 15.5,
    fontFamily: fonts.bold,
    marginBottom: 8,
  },
  paragraph: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    fontFamily: fonts.regular,
    lineHeight: 22,
  },
  bullet: {
    color: creamTheme.textSecondary,
    fontSize: 13.5,
    fontFamily: fonts.regular,
    lineHeight: 22,
    marginTop: 6,
    paddingLeft: 4,
  },
});
