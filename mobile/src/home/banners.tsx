import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, View, useWindowDimensions, type FlatList as FL, FlatList } from 'react-native';
import type { Banner } from '@eg/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';

/** Where each banner action goes. `link` is handled separately (https only). */
const ROUTE: Record<string, Href> = {
  plans: '/plans',
  daily_quiz: '/(tabs)',
  live: '/live',
  battle: '/battle',
  planner: '/(tabs)/planner',
  tests: '/(tabs)/tests',
  notes: '/notes',
  current_affairs: '/ca',
  mistakes: '/mistakes',
  announcements: '/announcements',
};

function open(b: Banner) {
  if (b.action === 'link') {
    if (b.linkUrl?.startsWith('https://')) void Linking.openURL(b.linkUrl).catch(() => undefined);
    return;
  }
  const to = ROUTE[b.action];
  if (to) router.push(to);
}

const GAP = 10;

/**
 * Promotion banners at the very top of Home. Uploaded at 1080×480 (9:4), shown full-width with rounded corners,
 * swipeable, auto-advancing, with dots. Renders nothing at all when there are no banners, so Home looks exactly as before.
 */
export function BannerCarousel() {
  const { api } = useAuth();
  const { b: pick } = useI18n();
  const { width } = useWindowDimensions();
  const q = useQuery({ queryKey: ['banners'], queryFn: () => api.banners(), staleTime: 2 * 60_000, retry: 1 });
  const items = (q.data ?? []).filter((x) => x.imageUrl);
  const [i, setI] = useState(0);
  const [touching, setTouching] = useState(false);
  const ref = useRef<FL<Banner>>(null);
  const w = width - 32;
  const h = Math.round((w * 4) / 9);
  const step = w + GAP;

  useEffect(() => {
    if (items.length < 2 || touching) return;
    const id = setInterval(() => {
      const next = (i + 1) % items.length;
      ref.current?.scrollToOffset({ offset: next * step, animated: true });
      setI(next);
    }, 5000);
    return () => clearInterval(id);
  }, [items.length, i, touching, step]);

  if (items.length === 0) return null;
  return (
    <View accessibilityRole="adjustable" style={{ marginHorizontal: -16 }}>
      <FlatList
        ref={ref}
        data={items}
        horizontal
        keyExtractor={(x) => x.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}
        onScrollBeginDrag={() => setTouching(true)}
        onScrollEndDrag={() => setTimeout(() => setTouching(false), 4000)}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / step))}
        getItemLayout={(_d, idx) => ({ length: step, offset: step * idx, index: idx })}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => open(item)}
            disabled={item.action === 'none'}
            accessibilityRole={item.action === 'none' ? 'image' : 'button'}
            accessibilityLabel={pick(item.titleEn, item.titleHi)}
            style={({ pressed }) => ({ width: w, height: h, borderRadius: 24, overflow: 'hidden', backgroundColor: C.primarySoft, transform: [{ scale: pressed ? 0.985 : 1 }], ...shadow.card })}
          >
            <Image source={{ uri: item.imageUrl! }} style={{ width: w, height: h }} resizeMode="cover" />
          </Pressable>
        )}
      />
      {items.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 }}>
          {items.map((x, n) => <View key={x.id} style={{ width: n === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: n === i ? C.primary : C.faint }} />)}
        </View>
      ) : null}
    </View>
  );
}
