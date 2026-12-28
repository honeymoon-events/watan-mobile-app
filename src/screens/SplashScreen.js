import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {Defs, Ellipse, RadialGradient, Rect, Stop} from 'react-native-svg';
import {locations} from '../data/locations';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../services/appConfigService';
import {colors, fonts} from '../theme/colors';

const LOGO_SRC = require('../assets/watan_logo.png');

const SILK_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const SOFT_EASE = Easing.inOut(Easing.sin);

const PARTICLE_CONFIGS = [
  {xPct: 0.16, yPct: 0.72, size: 3.5, delay: 200, duration: 3800, drift: -46},
  {xPct: 0.28, yPct: 0.8, size: 2.5, delay: 750, duration: 4200, drift: -58},
  {xPct: 0.43, yPct: 0.76, size: 4, delay: 100, duration: 4000, drift: -52},
  {xPct: 0.61, yPct: 0.82, size: 3, delay: 500, duration: 4400, drift: -62},
  {xPct: 0.77, yPct: 0.73, size: 3.5, delay: 300, duration: 3900, drift: -48},
  {xPct: 0.86, yPct: 0.65, size: 2.5, delay: 900, duration: 4100, drift: -44},
  {xPct: 0.24, yPct: 0.3, size: 2.5, delay: 650, duration: 4300, drift: -36},
  {xPct: 0.74, yPct: 0.28, size: 3, delay: 400, duration: 4100, drift: -40},
  {xPct: 0.52, yPct: 0.88, size: 2.5, delay: 1100, duration: 3700, drift: -54},
];

function FloatingEmber({config, width, height}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(config.delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.75,
              duration: config.duration * 0.35,
              easing: SOFT_EASE,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.18,
              duration: config.duration * 0.4,
              easing: SOFT_EASE,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: config.duration * 0.25,
              easing: SOFT_EASE,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(translateY, {
            toValue: config.drift,
            duration: config.duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [config.delay, config.drift, config.duration, opacity, translateY]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ember,
        {
          left: width * config.xPct,
          top: height * config.yPct,
          width: config.size,
          height: config.size,
          borderRadius: config.size / 2,
          opacity,
          transform: [{translateY}],
        },
      ]}
    />
  );
}

export default function SplashScreen({onFinish}) {
  const {width, height} = useWindowDimensions();
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const splashPage = appConfig.pages?.splash || {};
  const splashTagline = splashPage.footerText || 'A taste of home.';
  const splashSubTagline =
    splashPage.headerSubtitle || 'CHARCOAL GRILL  ·  FOUR LONDON TABLES';

  // Screen exit
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenScale = useRef(new Animated.Value(1)).current;

  // Ambient glow
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0.92)).current;

  // Rotating geometric diamond frames
  const frameOpacity = useRef(new Animated.Value(0)).current;
  const frameScale = useRef(new Animated.Value(0.84)).current;
  const outerRotate = useRef(new Animated.Value(0)).current;
  const innerRotate = useRef(new Animated.Value(0)).current;

  // Logo reveal
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const logoY = useRef(new Animated.Value(10)).current;

  // Golden center dot
  const dotOpacity = useRef(new Animated.Value(0)).current;
  const dotScale = useRef(new Animated.Value(0.4)).current;

  // Tagline reveal
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(12)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const subY = useRef(new Animated.Value(8)).current;

  // All 4 locations slow reveal
  const dividerScaleX = useRef(new Animated.Value(0)).current;
  const dividerOpacity = useRef(new Animated.Value(0)).current;
  const locAnims = useRef(
    locations.map(() => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(10),
    })),
  ).current;

  const frameSize = useMemo(
    () => Math.min(Math.max(width * 0.56, 200), 252),
    [width],
  );

  const outerSpin = outerRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['16deg', '32deg'],
  });

  const innerSpin = innerRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['44deg', '28deg'],
  });

  useEffect(() => {
    // Slow continuous geometric frame drift
    const frameDrift = Animated.parallel([
      Animated.timing(outerRotate, {
        toValue: 1,
        duration: 7200,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(innerRotate, {
        toValue: 1,
        duration: 7200,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]);

    // Choreographed cinematic reveal matching final.mp4
    const sequence = Animated.parallel([
      // Ambient radial spotlight blooms smoothly
      Animated.timing(glowOpacity, {
        toValue: 1,
        duration: 1400,
        easing: SILK_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(glowScale, {
        toValue: 1.04,
        duration: 5000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      // Geometric frames reveal & drift
      Animated.sequence([
        Animated.delay(150),
        Animated.parallel([
          Animated.timing(frameOpacity, {
            toValue: 1,
            duration: 1400,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(frameScale, {
            toValue: 1,
            duration: 1800,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Watan logo slowly reveals at center
      Animated.sequence([
        Animated.delay(280),
        Animated.parallel([
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 1250,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 1550,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(logoY, {
            toValue: 0,
            duration: 1350,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Glowing golden square dot beneath logo
      Animated.sequence([
        Animated.delay(1050),
        Animated.parallel([
          Animated.timing(dotOpacity, {
            toValue: 1,
            duration: 700,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.spring(dotScale, {
            toValue: 1,
            friction: 6,
            tension: 48,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Tagline "A taste of home."
      Animated.sequence([
        Animated.delay(1550),
        Animated.parallel([
          Animated.timing(taglineOpacity, {
            toValue: 1,
            duration: 950,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(taglineY, {
            toValue: 0,
            duration: 950,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Sub-line "CHARCOAL GRILL · FOUR LONDON TABLES"
      Animated.sequence([
        Animated.delay(1950),
        Animated.parallel([
          Animated.timing(subOpacity, {
            toValue: 1,
            duration: 900,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(subY, {
            toValue: 0,
            duration: 900,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Hairline divider + staggered reveal of all 4 London locations
      Animated.sequence([
        Animated.delay(2400),
        Animated.parallel([
          Animated.timing(dividerOpacity, {
            toValue: 1,
            duration: 750,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
          Animated.timing(dividerScaleX, {
            toValue: 1,
            duration: 850,
            easing: SILK_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),

      Animated.sequence([
        Animated.delay(2600),
        Animated.stagger(
          220,
          locAnims.map(anim =>
            Animated.parallel([
              Animated.timing(anim.opacity, {
                toValue: 1,
                duration: 850,
                easing: SILK_EASE,
                useNativeDriver: true,
              }),
              Animated.timing(anim.translateY, {
                toValue: 0,
                duration: 850,
                easing: SILK_EASE,
                useNativeDriver: true,
              }),
            ]),
          ),
        ),
      ]),
    ]);

    frameDrift.start();
    sequence.start();

    const finishTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: 600,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(screenScale, {
          toValue: 1.025,
          duration: 600,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (onFinish) {
          onFinish();
        }
      });
    }, 5100);

    return () => {
      clearTimeout(finishTimer);
      frameDrift.stop();
      sequence.stop();
    };
  }, [
    dividerOpacity,
    dividerScaleX,
    dotOpacity,
    dotScale,
    frameOpacity,
    frameScale,
    glowOpacity,
    glowScale,
    innerRotate,
    locAnims,
    logoOpacity,
    logoScale,
    logoY,
    onFinish,
    outerRotate,
    screenOpacity,
    screenScale,
    subOpacity,
    subY,
    taglineOpacity,
    taglineY,
  ]);

  return (
    <Animated.View
      style={[
        styles.root,
        {
          opacity: screenOpacity,
          transform: [{scale: screenScale}],
        },
      ]}>
      {/* Warm obsidian radial spotlight & subtle elliptical vignette */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {opacity: glowOpacity, transform: [{scale: glowScale}]},
        ]}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 840"
          preserveAspectRatio="xMidYMid slice">
          <Defs>
            <RadialGradient id="cinemaCoreGlow" cx="50%" cy="46%" r="54%">
              <Stop offset="0%" stopColor="#D4B275" stopOpacity="0.16" />
              <Stop offset="42%" stopColor="#8B6B32" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#0A0805" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="400" height="840" fill="#0A0805" />
          <Rect width="400" height="840" fill="url(#cinemaCoreGlow)" />
          <Ellipse
            cx="200"
            cy="386"
            rx="155"
            ry="230"
            fill="none"
            stroke="#D4B275"
            strokeOpacity="0.035"
            strokeWidth="1"
          />
          <Ellipse
            cx="200"
            cy="386"
            rx="210"
            ry="320"
            fill="none"
            stroke="#D4B275"
            strokeOpacity="0.025"
            strokeWidth="1"
          />
        </Svg>
      </Animated.View>

      {/* Subtle floating golden dust particles */}
      {PARTICLE_CONFIGS.map((config, idx) => (
        <FloatingEmber
          key={`ember-${idx}`}
          config={config}
          width={width}
          height={height}
        />
      ))}

      {/* Main centered composition */}
      <View style={styles.center}>
        {/* Geometric overlapping diamond frames behind the logo */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.frameWrap,
            {
              opacity: frameOpacity,
              transform: [{scale: frameScale}],
            },
          ]}>
          <Animated.View
            style={[
              styles.geometricFrame,
              styles.geometricFrameOuter,
              {
                width: frameSize,
                height: frameSize,
                transform: [{rotate: outerSpin}],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.geometricFrame,
              styles.geometricFrameInner,
              {
                width: frameSize,
                height: frameSize,
                transform: [{rotate: innerSpin}],
              },
            ]}
          />
        </Animated.View>

        {/* Logo */}
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [{scale: logoScale}, {translateY: logoY}],
          }}>
          <Image
            source={LOGO_SRC}
            style={styles.logo}
            resizeMode="contain"
            fadeDuration={0}
          />
        </Animated.View>

        {/* Signature diamond divider matching WatanLogo exactly */}
        <Animated.View
          style={[
            styles.logoDividerRow,
            {
              opacity: dotOpacity,
              transform: [{scaleX: dotScale}],
            },
          ]}>
          <View style={styles.logoDividerLine} />
          <View style={styles.logoDividerDiamond} />
          <View style={styles.logoDividerLine} />
        </Animated.View>

        {/* Tagline */}
        <Animated.View
          style={[
            styles.taglineWrap,
            {
              opacity: taglineOpacity,
              transform: [{translateY: taglineY}],
            },
          ]}>
          <Text style={styles.tagline}>
            {splashTagline === 'A taste of home.' ? (
              <>
                A taste of <Text style={styles.taglineItalic}>home.</Text>
              </>
            ) : (
              splashTagline
            )}
          </Text>
        </Animated.View>

        {/* Sub-tagline */}
        <Animated.View
          style={{
            opacity: subOpacity,
            transform: [{translateY: subY}],
          }}>
          <Text style={styles.subTagline}>{splashSubTagline}</Text>
        </Animated.View>

        {/* Highlighted 4 London locations directly in main hero stage */}
        <View style={styles.locationsSection}>
          <Animated.View
            style={[
              styles.divider,
              {
                opacity: dividerOpacity,
                transform: [{scaleX: dividerScaleX}],
              },
            ]}
          />

          <View style={styles.locGrid}>
            {locations.map((branch, idx) => {
              const anim = locAnims[idx];
              return (
                <Animated.View
                  key={branch.id}
                  style={[
                    styles.locPill,
                    {
                      opacity: anim.opacity,
                      transform: [{translateY: anim.translateY}],
                    },
                  ]}>
                  <View style={styles.locPillDot} />
                  <Text style={styles.locName} numberOfLines={1}>
                    {branch.area.toUpperCase()}
                  </Text>
                </Animated.View>
              );
            })}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0805',
  },
  ember: {
    position: 'absolute',
    backgroundColor: '#D4B275',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 32,
  },
  frameWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  geometricFrame: {
    position: 'absolute',
    borderWidth: 1,
  },
  geometricFrameOuter: {
    borderColor: 'rgba(212, 178, 117, 0.16)',
  },
  geometricFrameInner: {
    borderColor: 'rgba(212, 178, 117, 0.11)',
  },
  logo: {
    width: 236,
    height: 98,
  },
  logoDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 132,
    marginTop: 14,
    marginBottom: 22,
  },
  logoDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(212, 178, 117, 0.42)',
  },
  logoDividerDiamond: {
    width: 7,
    height: 7,
    backgroundColor: colors.gold,
    transform: [{rotate: '45deg'}],
    marginHorizontal: 9,
    shadowColor: '#D4B275',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.75,
    shadowRadius: 8,
    elevation: 4,
  },
  taglineWrap: {
    alignItems: 'center',
  },
  tagline: {
    color: colors.cream,
    fontSize: 22,
    fontFamily: fonts.bold,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  taglineItalic: {
    color: colors.gold,
    fontFamily: fonts.boldItalic,
  },
  subTagline: {
    color: '#8F897D',
    fontSize: 9.5,
    fontFamily: fonts.semiBold,
    letterSpacing: 2.3,
    marginTop: 8,
    textAlign: 'center',
  },
  locationsSection: {
    marginTop: 28,
    width: '100%',
    maxWidth: 300,
    alignItems: 'center',
  },
  divider: {
    width: 68,
    height: 1,
    backgroundColor: 'rgba(212, 178, 117, 0.52)',
    marginBottom: 18,
  },
  locGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.52)',
    backgroundColor: 'rgba(212, 178, 117, 0.12)',
    shadowColor: '#D4B275',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 3,
  },
  locPillDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E5C687',
  },
  locName: {
    color: '#F5DFB0',
    fontSize: 10.5,
    fontFamily: fonts.bold,
    letterSpacing: 1.8,
  },
});
