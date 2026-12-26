import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * How much of the screen the on-screen keyboard covers, so a chat box can sit just above it like WhatsApp.
 * Measured from the keyboard events instead of relying on the window resizing, which does not happen with edge-to-edge Android.
 * Subtracts the bottom safe-area inset the screen already pads.
 */
export function useKeyboardHeight(onShow?: () => void): number {
  const [h, setH] = useState(0);
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      setH(Math.max(0, e.endCoordinates.height - bottom));
      onShow?.();
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => { show.remove(); hide.remove(); };
  }, [bottom, onShow]);
  return h;
}
