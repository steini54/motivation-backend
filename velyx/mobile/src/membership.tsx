import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { AccessSummary, PartnerLanguage } from "./api";
import { languageNames, type Locale } from "./i18n";
import { colors, serif } from "./styles";

const partners: PartnerLanguage[] = ["it", "fr", "en"];
const FREE_SENTENCES = 2;

/** Free allowance per language pair as pills that scroll sideways. `inset` is the padding of the surrounding card. */
export function QuotaPills({ locale, remaining, label, inset }: {
  locale: Locale; remaining: AccessSummary["remaining"]; label: string; inset: number;
}) {
  const names = languageNames[locale];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -inset }}
      contentContainerStyle={[local.pills, { paddingHorizontal: inset }]}>
      {partners.map((partner) => {
        const left = remaining[partner];
        const status = label.replace("{count}", String(left));
        return (
          <View key={partner} accessible accessibilityLabel={`${names.de}, ${names[partner]}: ${status}`}
            style={[local.pill, left === 0 && local.pillEmpty]}>
            <Text style={local.pillTitle}>{names.de} ↔ {names[partner]}</Text>
            <View style={local.pillStatus}>
              {Array.from({ length: FREE_SENTENCES }, (_, index) => (
                <View key={index} style={[local.dot, index < left && local.dotLeft]} />
              ))}
              <Text style={local.pillCount}>{status}</Text>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

export function Benefits({ items }: { items: string[] }) {
  return (
    <View style={local.benefits}>
      {items.map((item) => (
        <View key={item} style={local.benefit}>
          <Ionicons name="checkmark-circle" size={21} color={colors.gold} />
          <Text style={local.benefitText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export function GoldButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [local.gold, disabled && local.dimmed, pressed && local.pressed]}>
      <Text style={local.goldLabel}>{label}</Text>
    </Pressable>
  );
}

/** Confirms a completed upgrade or a restored subscription. */
export function ActivationDialog({ title, detail, items, action, onDone }: {
  title: string; detail: string; items: string[]; action: string; onDone: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || reduced) return;
      scale.setValue(0.6);
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    }).catch(() => undefined);
    return () => {
      active = false;
      scale.stopAnimation();
    };
  }, []);

  return (
    <View style={local.backdrop}>
      <ScrollView style={local.dialogScroll} contentContainerStyle={local.dialogFrame}>
        <View accessibilityViewIsModal style={local.dialog}>
          <Animated.View style={[local.medal, { transform: [{ scale }] }]}>
            <Ionicons name="star" size={38} color={colors.night} />
          </Animated.View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={local.dialogTitle}>{title}</Text>
          <Text style={local.dialogDetail}>{detail}</Text>
          <Benefits items={items} />
          <View style={local.stretch}><GoldButton label={action} onPress={onDone} /></View>
        </View>
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  pills: { gap: 10 },
  pill: { minWidth: 196, paddingHorizontal: 20, paddingVertical: 13, gap: 7, borderRadius: 34, backgroundColor: colors.tint },
  pillEmpty: { backgroundColor: "#ebebe3" },
  pillTitle: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: "700" },
  pillStatus: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: colors.teal },
  dotLeft: { backgroundColor: colors.teal },
  pillCount: { marginLeft: 3, color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "600" },
  benefits: { alignSelf: "stretch", gap: 13 },
  benefit: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  benefitText: { flex: 1, color: colors.surface, fontSize: 16, lineHeight: 22 },
  gold: { minHeight: 54, paddingHorizontal: 20, paddingVertical: 14, alignItems: "center", justifyContent: "center", borderRadius: 27, backgroundColor: colors.gold },
  goldLabel: { color: colors.night, fontSize: 17, fontWeight: "800", textAlign: "center" },
  dimmed: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "#000000b3" },
  dialogScroll: { flex: 1 },
  dialogFrame: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 48 },
  dialog: { alignSelf: "center", width: "100%", maxWidth: 420, gap: 18, padding: 26, alignItems: "center",
    borderRadius: 28, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.night },
  medal: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  dialogTitle: { color: colors.surface, fontFamily: serif, fontSize: 30, lineHeight: 38, textAlign: "center" },
  dialogDetail: { color: colors.nightMuted, fontSize: 16, lineHeight: 23, textAlign: "center" },
  stretch: { alignSelf: "stretch" },
});
