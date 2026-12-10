import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { IconName } from "./components";
import type { UiCopy } from "./uiCopy";
import { colors } from "./styles";

export type TabId = "translate" | "conversation" | "phrasebook" | "account";
export const tabOrder: TabId[] = ["translate", "conversation", "phrasebook", "account"];

const tabs: Record<TabId, { label: keyof UiCopy; icon: IconName; activeIcon: IconName }> = {
  translate: { label: "tabTranslate", icon: "language-outline", activeIcon: "language" },
  conversation: { label: "tabConversation", icon: "chatbubbles-outline", activeIcon: "chatbubbles" },
  phrasebook: { label: "tabPhrasebook", icon: "book-outline", activeIcon: "book" },
  account: { label: "tabAccount", icon: "person-circle-outline", activeIcon: "person-circle" },
};

export function TabBar({ active, copy, onSelect }: { active: TabId; copy: UiCopy; onSelect: (tab: TabId) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[local.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {tabOrder.map((tab) => {
        const selected = tab === active;
        const label = copy[tabs[tab].label];
        return (
          <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
            onPress={() => onSelect(tab)} style={({ pressed }) => [local.tab, pressed && local.pressed]}>
            {/* The top marker and filled icon show the active tab without relying on color alone. */}
            <View style={[local.marker, selected && local.markerActive]} />
            <Ionicons name={selected ? tabs[tab].activeIcon : tabs[tab].icon} size={23} color={selected ? colors.teal : colors.muted} />
            <Text numberOfLines={1} style={[local.label, selected && local.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const local = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.rule, backgroundColor: colors.surface },
  tab: { flex: 1, minHeight: 58, alignItems: "center", justifyContent: "flex-start", gap: 2, paddingBottom: 4 },
  marker: { width: 32, height: 3, marginBottom: 6, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: "transparent" },
  markerActive: { backgroundColor: colors.teal },
  label: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  labelActive: { color: colors.teal, fontWeight: "800" },
  pressed: { opacity: 0.7 },
});
