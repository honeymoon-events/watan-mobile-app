import React from 'react';
import {StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors} from '../theme/colors';

export default function GradientBox({
  children,
  style,
  gradientColors = [colors.gold, colors.goldDark],
  start = {x: 0, y: 0},
  end = {x: 1, y: 0},
}) {
  return (
    <View style={[style, styles.wrap]}>
      <LinearGradient
        colors={gradientColors}
        start={start}
        end={end}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
