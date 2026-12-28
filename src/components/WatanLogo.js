import React, {useEffect, useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../services/appConfigService';
import {colors} from '../theme/colors';

const LOGO_SRC = require('../assets/watan_logo.png');

export default function WatanLogo({compact = false, showDivider = true, logoUrl}) {
  const [remoteLogo, setRemoteLogo] = useState(DEFAULT_APP_CONFIG.logoUrl);

  useEffect(() => {
    if (logoUrl !== undefined) {
      return undefined;
    }
    return subscribeAppConfig(cfg => {
      setRemoteLogo(cfg?.logoUrl || '');
    });
  }, [logoUrl]);

  const activeUrl = logoUrl !== undefined ? logoUrl : remoteLogo;
  const source =
    typeof activeUrl === 'string' && /^https?:\/\//i.test(activeUrl)
      ? {uri: activeUrl}
      : LOGO_SRC;

  return (
    <View style={styles.wrap}>
      <Image
        source={source}
        style={compact ? styles.logoCompact : styles.logo}
        resizeMode="contain"
        fadeDuration={0}
      />
      {showDivider ? (
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <View style={styles.diamond} />
          <View style={styles.dividerLine} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  logo: {
    width: 170,
    height: 68,
  },
  logoCompact: {
    width: 120,
    height: 48,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    width: 120,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(212, 178, 117, 0.35)',
  },
  diamond: {
    width: 6,
    height: 6,
    backgroundColor: colors.gold,
    transform: [{rotate: '45deg'}],
    marginHorizontal: 8,
  },
});
