import React from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Defs, RadialGradient, Rect, Stop} from 'react-native-svg';
import {colors} from '../theme/colors';

export default function BrandBackdrop({children}) {
  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 840"
          preserveAspectRatio="xMidYMid slice">
          <Defs>
            <RadialGradient id="softGoldGlow" cx="50%" cy="16%" r="58%">
              <Stop offset="0%" stopColor="#D4B275" stopOpacity="0.12" />
              <Stop offset="55%" stopColor="#D4B275" stopOpacity="0.03" />
              <Stop offset="100%" stopColor="#0E0D0B" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="400" height="840" fill="#0E0D0B" />
          <Rect width="400" height="840" fill="url(#softGoldGlow)" />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
