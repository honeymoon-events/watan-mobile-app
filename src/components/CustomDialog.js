import React from 'react';
import {Modal, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import GradientBox from './GradientBox';
import {cardShadow, colors, creamTheme, fonts} from '../theme/colors';

export default function CustomDialog({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  showCancel = false,
  children,
}) {
  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, cardShadow]}>
          <View style={styles.accentBar} />
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {children}
          <View style={styles.actions}>
            {showCancel ? (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                activeOpacity={0.8}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={onConfirm || onClose}
              activeOpacity={0.88}>
              <GradientBox style={styles.button}>
                <Text style={styles.buttonText}>{confirmLabel}</Text>
              </GradientBox>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 13, 11, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: creamTheme.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: creamTheme.border,
    padding: 22,
    overflow: 'hidden',
  },
  accentBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: creamTheme.gold,
    marginBottom: 14,
  },
  title: {
    color: creamTheme.text,
    fontSize: 20,
    fontFamily: fonts.bold,
    marginBottom: 8,
  },
  message: {
    color: creamTheme.textSecondary,
    fontSize: 14,
    fontFamily: fonts.regular,
    lineHeight: 20,
    marginBottom: 18,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  cancelButton: {
    minHeight: 46,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: creamTheme.bg,
    borderWidth: 1,
    borderColor: creamTheme.border,
  },
  cancelText: {
    color: creamTheme.textSecondary,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  buttonText: {
    color: colors.background,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
});
