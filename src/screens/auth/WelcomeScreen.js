import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowRight, Sparkles} from 'lucide-react-native';
import {useDispatch, useSelector} from 'react-redux';
import BrandBackdrop from '../../components/BrandBackdrop';
import GradientBox from '../../components/GradientBox';
import WatanLogo from '../../components/WatanLogo';
import {getBranchById} from '../../data/locations';
import {formatPence, menuData} from '../../data/menuData';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../../services/appConfigService';
import {enterGuestMode} from '../../store/authSlice';
import {resetLocationSelection} from '../../store/cartSlice';
import {cardShadow, colors, fonts} from '../../theme/colors';

const signatureDish = menuData.find(m => m.id === 'kg-1') || menuData[0];

export default function WelcomeScreen({navigation}) {
  const dispatch = useDispatch();
  const selectedBranchId = useSelector(state => state.cart.selectedBranchId);
  const branch = getBranchById(selectedBranchId);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const headOpacity = useRef(new Animated.Value(0)).current;
  const headY = useRef(new Animated.Value(12)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.93)).current;
  const actionsOpacity = useRef(new Animated.Value(0)).current;
  const actionsY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.stagger(140, [
      Animated.parallel([
        Animated.timing(headOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(headY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 550,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 7,
          tension: 48,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(actionsOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(actionsY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [actionsOpacity, actionsY, cardOpacity, cardScale, headOpacity, headY]);

  const welcomePage = appConfig.pages?.welcome || {};
  const welcomeTitle =
    welcomePage.headerTitle ||
    `${appConfig.welcomeHeadline} ${appConfig.welcomeHeadlineAccent}`.trim();
  const welcomeSubtitle =
    welcomePage.headerSubtitle || appConfig.welcomeSubtitle;
  const welcomeExploreBtn =
    welcomePage.primaryCta || appConfig.welcomeExploreBtn;
  const welcomeSignInBtn =
    welcomePage.secondaryCta || appConfig.welcomeSignInBtn;
  const welcomeFooterText = welcomePage.footerText || '';

  return (
    <BrandBackdrop>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <Animated.View
            style={[
              styles.headBlock,
              {
                opacity: headOpacity,
                transform: [{translateY: headY}],
              },
            ]}>
            <WatanLogo />

            <Text style={styles.eyebrow}>
              {branch.name.toUpperCase()} · 100% HALAL
            </Text>

            <Text style={styles.headline}>
              {welcomePage.headerTitle ? (
                welcomeTitle
              ) : (
                <>
                  {appConfig.welcomeHeadline}{' '}
                  <Text style={styles.headlineItalic}>
                    {appConfig.welcomeHeadlineAccent}
                  </Text>
                </>
              )}
            </Text>
            <Text style={styles.subtitle}>{welcomeSubtitle}</Text>
          </Animated.View>

          {/* Arched signature dish card */}
          <Animated.View
            style={[
              styles.archCard,
              cardShadow,
              {
                opacity: cardOpacity,
                transform: [{scale: cardScale}],
              },
            ]}>
            <View style={styles.archImageWrap}>
              <Image
                source={{
                  uri:
                    appConfig.welcomeSignatureImage || signatureDish.image,
                }}
                style={styles.archImage}
                resizeMode="cover"
                fadeDuration={0}
              />
              <View style={styles.archBadge}>
                <Sparkles size={12} color={colors.background} />
                <Text style={styles.archBadgeText}>SIGNATURE</Text>
              </View>
            </View>
            <View style={styles.archFooter}>
              <View style={styles.dishInfo}>
                <Text style={styles.dishTitle}>
                  {appConfig.welcomeSignatureName || signatureDish.name}
                </Text>
                <Text style={styles.dishSub} numberOfLines={1}>
                  {appConfig.welcomeSignatureSub}
                </Text>
              </View>
              <Text style={styles.dishPrice}>
                {formatPence(signatureDish.pricePence)}
              </Text>
            </View>
          </Animated.View>

          {/* Animated Actions */}
          <Animated.View
            style={[
              styles.actionsBlock,
              {
                opacity: actionsOpacity,
                transform: [{translateY: actionsY}],
              },
            ]}>
            <TouchableOpacity
              onPress={() => dispatch(enterGuestMode())}
              activeOpacity={0.9}
              style={styles.primaryTouch}>
              <GradientBox style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>{welcomeExploreBtn}</Text>
                <ArrowRight size={18} color={colors.background} />
              </GradientBox>
            </TouchableOpacity>

            <View style={styles.authRow}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('SignIn')}
                activeOpacity={0.85}>
                <Text style={styles.secondaryBtnText}>{welcomeSignInBtn}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => navigation.navigate('Register')}
                activeOpacity={0.85}>
                <Text style={styles.outlineBtnText}>
                  {appConfig.welcomeCreateBtn}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => dispatch(resetLocationSelection())}
              activeOpacity={0.8}>
              <Text style={styles.footerNote}>
                {welcomeFooterText ? `${welcomeFooterText} · ` : `${branch.address} · `}
                <Text style={styles.changeLink}>Change location</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </BrandBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headBlock: {
    alignItems: 'center',
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 11,
    fontFamily: fonts.bold,
    letterSpacing: 2.2,
    marginTop: 16,
    textAlign: 'center',
  },
  headline: {
    color: colors.cream,
    fontSize: 34,
    fontFamily: fonts.bold,
    textAlign: 'center',
    marginTop: 8,
  },
  headlineItalic: {
    color: colors.gold,
    fontFamily: fonts.boldItalic,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
    paddingHorizontal: 8,
  },
  archCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 140,
    borderTopRightRadius: 140,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 20,
  },
  archImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: colors.surfaceElevated,
  },
  archImage: {
    width: '100%',
    height: '100%',
  },
  archBadge: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  archBadgeText: {
    color: colors.background,
    fontSize: 10,
    fontFamily: fonts.extraBold,
    letterSpacing: 1,
  },
  archFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  dishInfo: {
    flex: 1,
  },
  dishTitle: {
    color: colors.cream,
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  dishSub: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  dishPrice: {
    color: colors.gold,
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  actionsBlock: {
    width: '100%',
    alignItems: 'center',
  },
  primaryTouch: {
    width: '100%',
    marginBottom: 12,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: colors.background,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  authRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: colors.cream,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
  outlineBtn: {
    flex: 1.3,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    color: colors.gold,
    fontSize: 14,
    fontFamily: fonts.semiBold,
  },
  footerNote: {
    color: colors.textMuted,
    fontSize: 11.5,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  changeLink: {
    color: colors.gold,
    fontFamily: fonts.bold,
    textDecorationLine: 'underline',
  },
});
