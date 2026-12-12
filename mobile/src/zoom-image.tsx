import { Maximize2, Minus, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Modal, Pressable, StatusBar, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useI18n } from '@/lib/i18n';
import { C } from '@/theme';

const MAX = 6;

/** Full-screen picture viewer: two-finger pinch to zoom, drag to move, double-tap to zoom in or out, and +/- buttons. */
export function ImageViewer({ uri, label, onClose }: { uri: string; label?: string; onClose: () => void }) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const saved = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(MAX, Math.max(1, saved.value * e.scale));
    })
    .onEnd(() => {
      saved.value = scale.value;
      if (scale.value < 1.02) { scale.value = withTiming(1); saved.value = 1; x.value = withTiming(0); y.value = withTiming(0); sx.value = 0; sy.value = 0; }
    });
  const pan = Gesture.Pan()
    .minPointers(1)
    .maxPointers(2)
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      const lx = ((scale.value - 1) * width) / 2;
      const ly = ((scale.value - 1) * height) / 2;
      x.value = Math.min(lx, Math.max(-lx, sx.value + e.translationX));
      y.value = Math.min(ly, Math.max(-ly, sy.value + e.translationY));
    })
    .onEnd(() => { sx.value = x.value; sy.value = y.value; });
  const double = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const to = scale.value > 1.2 ? 1 : 2.5;
      scale.value = withTiming(to); saved.value = to;
      x.value = withTiming(0); y.value = withTiming(0); sx.value = 0; sy.value = 0;
    });
  const gesture = Gesture.Race(double, Gesture.Simultaneous(pinch, pan));

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));
  const zoomBy = (f: number) => {
    const to = Math.min(MAX, Math.max(1, saved.value * f));
    scale.value = withTiming(to); saved.value = to;
    if (to === 1) { x.value = withTiming(0); y.value = withTiming(0); sx.value = 0; sy.value = 0; }
  };
  const btn = { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar hidden />
      {/* a Modal is its own window on Android, so it needs its own gesture root */}
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
        <GestureDetector gesture={gesture}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.Image source={{ uri }} accessibilityLabel={label} resizeMode="contain" style={[{ width, height }, style]} />
          </View>
        </GestureDetector>
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 36, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12.5 }}>{t('zoom.hint')}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('zoom.close')} style={btn}><X size={22} color="#fff" /></Pressable>
        </View>
        <View style={{ position: 'absolute', bottom: 36, alignSelf: 'center', flexDirection: 'row', gap: 14 }}>
          <Pressable onPress={() => zoomBy(1 / 1.6)} accessibilityRole="button" accessibilityLabel={t('zoom.out')} style={btn}><Minus size={22} color="#fff" /></Pressable>
          <Pressable onPress={() => zoomBy(0)} accessibilityRole="button" accessibilityLabel={t('zoom.reset')} style={btn}><Maximize2 size={20} color="#fff" /></Pressable>
          <Pressable onPress={() => zoomBy(1.6)} accessibilityRole="button" accessibilityLabel={t('zoom.in')} style={btn}><Plus size={22} color="#fff" /></Pressable>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** A picture in the page that opens the viewer when tapped. */
export function ZoomableImage({ uri, label, aspectRatio }: { uri: string; label?: string; aspectRatio: number }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="imagebutton" accessibilityLabel={label || t('zoom.open')} style={{ marginVertical: 8 }}>
        <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', aspectRatio, borderRadius: 12, backgroundColor: C.white }} />
        <View style={{ position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(15,23,42,0.72)', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Maximize2 size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>{t('zoom.open')}</Text>
        </View>
      </Pressable>
      {open ? <ImageViewer uri={uri} label={label} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
