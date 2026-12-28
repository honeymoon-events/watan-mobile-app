import React from 'react';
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
    <LinearGradient colors={gradientColors} start={start} end={end} style={style}>
      {children}
    </LinearGradient>
  );
}
