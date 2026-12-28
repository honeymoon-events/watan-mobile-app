export const fonts = {
  light: 'Poppins-Light',
  regular: 'Poppins-Regular',
  italic: 'Poppins-Italic',
  medium: 'Poppins-Medium',
  mediumItalic: 'Poppins-MediumItalic',
  semiBold: 'Poppins-SemiBold',
  semiBoldItalic: 'Poppins-SemiBoldItalic',
  bold: 'Poppins-Bold',
  boldItalic: 'Poppins-BoldItalic',
  extraBold: 'Poppins-ExtraBold',
  black: 'Poppins-Black',
  // Legacy aliases redirected to Poppins so every surface uses Poppins
  serif: 'Poppins-Bold',
  mono: 'Poppins-SemiBold',
};

export function getPoppinsFont(fontWeight, fontStyle) {
  const isItalic = fontStyle === 'italic';
  const weight = String(fontWeight ?? '400').toLowerCase();

  if (weight === '300' || weight === 'light') {
    return isItalic ? fonts.italic : fonts.light;
  }
  if (weight === '500' || weight === 'medium') {
    return isItalic ? fonts.mediumItalic : fonts.medium;
  }
  if (weight === '600' || weight === 'semibold') {
    return isItalic ? fonts.semiBoldItalic : fonts.semiBold;
  }
  if (weight === '700' || weight === 'bold') {
    return isItalic ? fonts.boldItalic : fonts.bold;
  }
  if (weight === '800' || weight === 'extrabold') {
    return isItalic ? fonts.boldItalic : fonts.extraBold;
  }
  if (weight === '900' || weight === 'black') {
    return isItalic ? fonts.boldItalic : fonts.black;
  }

  return isItalic ? fonts.italic : fonts.regular;
}

export default fonts;
