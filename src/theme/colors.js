import {Platform} from 'react-native';
import {fonts as poppinsFonts} from './typography';

export const colors = {
  background: '#0E0D0B',
  surface: '#1A1814',
  surfaceElevated: '#23201A',
  gold: '#D4B275',
  goldDark: '#B8892B',
  goldSoft: 'rgba(212, 178, 117, 0.14)',
  cream: '#F7F5F0',
  textPrimary: '#F7F5F0',
  textSecondary: '#C8C2B6',
  textMuted: '#8F897D',
  border: '#2E2A22',
  danger: '#E06C65',
  dangerSoft: 'rgba(224, 108, 101, 0.16)',
  success: '#4CAF50',
  successSoft: 'rgba(76, 175, 80, 0.16)',
};

export const fonts = poppinsFonts;

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  android: {
    elevation: 4,
  },
});

export const creamTheme = {
  bg: '#F7F5F0',
  card: '#FFFFFF',
  cardAlt: '#EFECE4',
  border: '#E6DFD3',
  text: '#1C1915',
  textSecondary: '#5C564D',
  textMuted: '#8A8377',
  gold: '#C49A45',
  goldDark: '#A67C2E',
  greenBg: '#E6F4EA',
  greenText: '#1E7E34',
  redBg: '#FDECEC',
  redText: '#C53030',
  goldPillBg: '#FAF3E3',
  goldPillText: '#9A7222',
};

export default colors;
