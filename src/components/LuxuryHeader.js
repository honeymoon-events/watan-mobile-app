import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Defs, RadialGradient, Rect, Stop} from 'react-native-svg';
import {colors} from '../theme/colors';

export default function LuxuryHeader({children, style}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, style, {paddingTop: insets.top + 8}]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 220"
          preserveAspectRatio="xMidYMid slice">
          <Defs>
            <RadialGradient id="headerGlow" cx="50%" cy="28%" r="72%">
              <Stop offset="0%" stopColor="#D4B275" stopOpacity="0.14" />
              <Stop offset="60%" stopColor="#D4B275" stopOpacity="0.03" />
              <Stop offset="100%" stopColor="#0E0D0B" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="400" height="220" fill="#0E0D0B" />
          <Rect width="400" height="220" fill="url(#headerGlow)" />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 178, 117, 0.22)',
  },
});
