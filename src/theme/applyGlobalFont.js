import React from 'react';
import {StyleSheet, Text, TextInput} from 'react-native';
import {fonts, getPoppinsFont} from './typography';

const ICON_FONT_PATTERN =
  /icon|awesome|entypo|evil|feather|foundation|ionic|material|octicons|simpleline|zocial|antdesign|fontawesome/i;

function resolvePoppinsStyle(style) {
  const flat = StyleSheet.flatten(style) || {};

  // Never override vector-icon font families
  if (flat.fontFamily && ICON_FONT_PATTERN.test(flat.fontFamily)) {
    return style;
  }

  // If a specific Poppins face is already set without conflicting weight/style, keep it
  const hasPoppins =
    typeof flat.fontFamily === 'string' && flat.fontFamily.startsWith('Poppins-');

  if (hasPoppins && !flat.fontWeight && !flat.fontStyle) {
    return style;
  }

  // Keep existing Poppins variant when no overriding weight/style is passed
  let targetFont = hasPoppins
    ? flat.fontFamily
    : getPoppinsFont(flat.fontWeight, flat.fontStyle);

  // If both a Poppins font and italic/weight are present, resolve the exact face
  if (hasPoppins && (flat.fontWeight || flat.fontStyle)) {
    targetFont = getPoppinsFont(
      flat.fontWeight ||
        (flat.fontFamily.includes('ExtraBold')
          ? '800'
          : flat.fontFamily.includes('Bold')
            ? '700'
            : flat.fontFamily.includes('SemiBold')
              ? '600'
              : flat.fontFamily.includes('Medium')
                ? '500'
                : flat.fontFamily.includes('Light')
                  ? '300'
                  : flat.fontFamily.includes('Black')
                    ? '900'
                    : '400'),
      flat.fontStyle,
    );
  }

  return [
    {fontFamily: fonts.regular},
    style,
    {
      fontFamily: targetFont,
      // On Android, leaving fontWeight or fontStyle with a custom TTF causes
      // fallback to system Roboto or fake bolding.
      fontWeight: undefined,
      fontStyle: undefined,
    },
  ];
}

function patchComponent(Component) {
  if (!Component || typeof Component.render !== 'function') {
    return;
  }
  const originalRender = Component.render;
  try {
    Component.render = function poppinsRender(props, ref) {
      const nextProps = {
        ...props,
        style: resolvePoppinsStyle(props?.style),
      };
      return originalRender.call(this, nextProps, ref);
    };
  } catch {
    // Graceful no-op if the component render descriptor is frozen
  }
}

let applied = false;

export function applyGlobalPoppins() {
  if (applied) {
    return;
  }
  applied = true;
  patchComponent(Text);
  patchComponent(TextInput);
}
