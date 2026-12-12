import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { AlertTriangle, ChevronRight, ExternalLink, Megaphone, Pin, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Announcement } from '@eg/api';
import { Reveal } from '@/anim';
import { useI18n } from '@/lib/i18n';
import { RichText, stripMarks } from '@/rich';
import { C, shadow } from '@/theme';
import { Button, Row, T } from '@/ui';

const KEY = 'eg_ann_dismissed';

/** colours per kind: an alert is red, a banner is gold, an update is the app's indigo */
const LOOK: Record<string, { grad: [string, string]; fg: string; soft: string; Icon: typeof Megaphone }> = {
  alert: { grad: ['#F36B6B', '#D63A4D'], fg: '#D63A4D', soft: '#FEE2E2', Icon: AlertTriangle },
  banner: { grad: ['#FFC14D', '#FF9A3D'], fg: '#B45309', soft: '#FFF2CC', Icon: Megaphone },
  update: { grad: ['#7B63FF', '#4A2FD1'], fg: '#4A2FD1', soft: '#E7E3FF', Icon: Megaphone },
};
const look = (kind: string) => LOOK[kind] ?? LOOK.update;
const safeLink = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

/** Remembers which non-pinned announcements the student has closed, so they do not keep coming back. */
function useDismissed() {
  const [gone, setGone] = useState<string[]>([]);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v) setGone(JSON.parse(v) as string[]); }).catch(() => undefined);
  }, []);
  const dismiss = useCallback((id: string) => {
    setGone((g) => {
      const next = [...g, id].slice(-50);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);
  return { gone, dismiss };
}

/** Full text of one announcement, with its link as a button. */
export function AnnouncementSheet({ item, onClose }: { item: Announcement | null; onClose: () => void }) {
  const { t, b, date } = useI18n();
  const l = look(item?.kind ?? 'update');
  const link = safeLink(item?.linkUrl ?? null);
  return (
    <Modal visible={!!item} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(26,26,59,0.45)', justifyContent: 'flex-end' }} onPress={onClose} accessibilityLabel={t('common.close')}>
        <Pressable onPress={() => undefined} style={{ backgroundColor: C.white, borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '82%' }}>
          <SafeAreaView edges={['bottom']}>
            <LinearGradient colors={l.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 18 }}>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><l.Icon size={22} color={C.white} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '800', letterSpacing: 0.8 }}>{t(`ann.kind.${item?.kind === 'alert' || item?.kind === 'banner' ? item.kind : 'update'}` as never).toUpperCase()}{item ? ` · ${date(item.publishedAt)}` : ''}</Text>
                  <RichText text={item ? b(item.titleEn, item.titleHi) : ''} style={{ color: C.white, fontSize: 20, fontWeight: '900', marginTop: 4, lineHeight: 26 }} />
                </View>
                <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><X size={18} color={C.white} /></Pressable>
              </Row>
            </LinearGradient>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
              <RichText text={item ? b(item.bodyEn, item.bodyHi) : ''} style={{ color: C.ink2, fontSize: 15.5, lineHeight: 24 }} />
              {link ? <Button title={t('ann.open')} icon={ExternalLink} onPress={() => void Linking.openURL(link).catch(() => undefined)} /> : null}
            </ScrollView>
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Announcements at the very top of Home. Pinned ones come first and cannot be closed; the others can. The first is a full card,
 * the rest are one-line rows, and "See all" opens the full list. Tapping opens the whole text (and its link).
 */
export function AnnouncementStack({ items }: { items: Announcement[] }) {
  const { t, b } = useI18n();
  const { gone, dismiss } = useDismissed();
  const [open, setOpen] = useState<Announcement | null>(null);
  const shown = items.filter((a) => a.pinned || !gone.includes(a.id)).sort((x, y) => Number(y.pinned) - Number(x.pinned));
  if (shown.length === 0) return null;
  const [first, ...rest] = shown;
  const l = look(first.kind);
  return (
    <Reveal>
      <View style={{ gap: 10 }}>
        <Pressable onPress={() => setOpen(first)} accessibilityRole="button" accessibilityLabel={stripMarks(b(first.titleEn, first.titleHi))} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
          <LinearGradient colors={l.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 16, overflow: 'hidden', ...shadow.card }}>
            <View style={{ position: 'absolute', right: -24, top: -24, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.14)' }} />
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><l.Icon size={21} color={C.white} /></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Row gap={6}>
                  {first.pinned ? <Pin size={12} color="rgba(255,255,255,0.9)" /> : null}
                  <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>{t('ann.title').toUpperCase()}</Text>
                </Row>
                <RichText text={b(first.titleEn, first.titleHi)} style={{ color: C.white, fontSize: 17, fontWeight: '900', lineHeight: 23 }} />
                <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.92)', fontSize: 13.5, lineHeight: 19 }}>{stripMarks(b(first.bodyEn, first.bodyHi))}</Text>
                <Row gap={2} style={{ marginTop: 4 }}>
                  <Text style={{ color: C.white, fontWeight: '800', fontSize: 13 }}>{t('ann.readMore')}</Text>
                  <ChevronRight size={16} color={C.white} />
                </Row>
              </View>
              {!first.pinned ? (
                <Pressable onPress={() => dismiss(first.id)} accessibilityRole="button" accessibilityLabel={t('ann.dismiss')} hitSlop={10} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><X size={16} color={C.white} /></Pressable>
              ) : null}
            </Row>
          </LinearGradient>
        </Pressable>
        {rest.slice(0, 2).map((a) => {
          const k = look(a.kind);
          return (
            <Pressable key={a.id} onPress={() => setOpen(a)} accessibilityRole="button" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], backgroundColor: C.white, borderRadius: 18, padding: 12, ...shadow.card })}>
              <Row>
                <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: k.soft, alignItems: 'center', justifyContent: 'center' }}><k.Icon size={17} color={k.fg} /></View>
                <Text numberOfLines={1} style={{ flex: 1, color: C.ink, fontWeight: '800', fontSize: 14 }}>{stripMarks(b(a.titleEn, a.titleHi))}</Text>
                <ChevronRight size={18} color={C.faint} />
              </Row>
            </Pressable>
          );
        })}
        {shown.length > 1 ? (
          <Pressable onPress={() => router.push('/announcements')} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-end' }}>
            <T v="small" color={C.primary} style={{ fontWeight: '800' }}>{t('ann.all')} ›</T>
          </Pressable>
        ) : null}
      </View>
      <AnnouncementSheet item={open} onClose={() => setOpen(null)} />
    </Reveal>
  );
}
