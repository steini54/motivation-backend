import { useState, type ComponentProps } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import Ionicons from "@expo/vector-icons/Ionicons";

import { languages, type Language, type LanguagePair } from "./api";
import { languageNames, messages, translationErrorMessage, type Locale } from "./i18n";
import type { PhraseInput } from "./phrasebook";
import { uiCopy } from "./uiCopy";
import { colors, styles } from "./styles";

export type IconName = ComponentProps<typeof Ionicons>["name"];
type Side = keyof LanguagePair;
const languageOptions = Object.keys(languages) as Language[];

/** Every pair must include German, so picking one side adjusts the other. */
export function pairWith(pair: LanguagePair, side: Side, language: Language): LanguagePair {
  const partner = pair.sourceLanguage === "de" ? pair.targetLanguage : pair.sourceLanguage;
  const other = language === "de" ? partner : "de";
  return side === "sourceLanguage"
    ? { sourceLanguage: language, targetLanguage: other }
    : { sourceLanguage: other, targetLanguage: language };
}

export function LanguagePairPicker({ locale, pair, disabled, labels, onChange }: {
  locale: Locale;
  pair: LanguagePair;
  disabled: boolean;
  labels: [string, string];
  onChange: (next: LanguagePair) => void;
}) {
  const t = messages[locale];
  const names = languageNames[locale];
  const [picker, setPicker] = useState<Side | null>(null);

  function renderSide(side: Side, label: string) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${names[pair[side]]}`}
        accessibilityState={{ disabled, expanded: picker === side }} disabled={disabled}
        onPress={() => setPicker(picker === side ? null : side)}
        style={({ pressed }) => [styles.language, picker === side && styles.activeLanguage, pressed && styles.pressed]}>
        <View style={styles.languageText}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.languageName}>{names[pair[side]]}</Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={colors.teal} />
      </Pressable>
    );
  }

  return (
    <View>
      <View style={styles.pair}>
        {renderSide("sourceLanguage", labels[0])}
        <Pressable accessibilityRole="button" accessibilityLabel={t.swap} disabled={disabled}
          onPress={() => {
            setPicker(null);
            onChange({ sourceLanguage: pair.targetLanguage, targetLanguage: pair.sourceLanguage });
          }}
          style={({ pressed }) => [styles.swap, disabled && styles.disabled, pressed && styles.pressed]}>
          <Ionicons name="swap-horizontal" size={22} color={colors.teal} />
        </Pressable>
        {renderSide("targetLanguage", labels[1])}
      </View>
      {picker && (
        <View style={styles.picker}>
          {languageOptions.map((language, index) => (
            <Pressable key={language} accessibilityRole="button" accessibilityLabel={names[language]}
              accessibilityState={{ selected: pair[picker] === language }}
              onPress={() => {
                setPicker(null);
                onChange(pairWith(pair, picker, language));
              }}
              style={({ pressed }) => [styles.option, index < languageOptions.length - 1 && styles.optionRule, pressed && styles.pressed]}>
              <Text style={styles.optionCode}>{language.toUpperCase()}</Text>
              <Text style={styles.optionLabel}>{names[language]}</Text>
              {pair[picker] === language && <Ionicons name="checkmark" size={18} color={colors.teal} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export type InputMode = "voice" | "text";

export function ModeToggle({ locale, mode, disabled, onChange }: {
  locale: Locale; mode: InputMode; disabled: boolean; onChange: (mode: InputMode) => void;
}) {
  const t = messages[locale];
  const options = [{ mode: "voice", icon: "mic-outline" }, { mode: "text", icon: "create-outline" }] as const;
  return (
    <View style={styles.modes} accessibilityRole="tablist">
      {options.map((option) => (
        <Pressable key={option.mode} accessibilityRole="button" accessibilityLabel={t[option.mode]}
          accessibilityState={{ selected: option.mode === mode, disabled }} disabled={disabled}
          onPress={() => onChange(option.mode)}
          style={({ pressed }) => [styles.mode, option.mode === mode && styles.activeMode, pressed && styles.pressed]}>
          <Ionicons name={option.icon} size={18} color={option.mode === mode ? colors.teal : colors.muted} />
          <Text style={[styles.modeLabel, option.mode === mode && styles.activeModeLabel]}>{t[option.mode]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ErrorBox({ message, onRetry, retryLabel }: { message: string; onRetry?: () => void; retryLabel: string }) {
  return (
    <View style={styles.errorBox}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorText}>{message}</Text>
      {onRetry && (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <Text style={styles.retryLabel}>{retryLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function errorText(locale: Locale, error: { key: "micPermission" | "micError" } | { code: string }) {
  return "key" in error ? messages[locale][error.key] : translationErrorMessage(locale, error.code);
}

export function SmallAction({ icon, label, onPress, disabled = false, active = false, danger = false }: {
  icon: IconName; label: string; onPress: () => void; disabled?: boolean; active?: boolean; danger?: boolean;
}) {
  const color = danger ? colors.error : colors.teal;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected: active }}
      disabled={disabled} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [shared.action, active && shared.activeAction, disabled && styles.disabled, pressed && styles.pressed]}>
      <Ionicons name={icon} size={17} color={color} />
      <Text style={[shared.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** Returns to the previous view. Sized to its label and kept clear of the masthead line. */
export function BackButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <View style={shared.back}><SmallAction icon="arrow-back" label={label} disabled={disabled} onPress={onPress} /></View>;
}

/** Copy, save, and show actions for a translation. Feedback stays next to the buttons. */
export function PhraseActions({ locale, phrase, saved, onSave, onShow }: {
  locale: Locale;
  phrase: PhraseInput;
  saved: boolean;
  onSave?: (phrase: PhraseInput) => Promise<boolean>;
  onShow: () => void;
}) {
  const u = uiCopy(locale);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function copy() {
    try {
      await Clipboard.setStringAsync(phrase.translation);
      setNote(u.copied);
    } catch {
      setNote(u.copyFailed);
    }
  }

  async function save() {
    if (!onSave || saving || saved) return;
    setSaving(true);
    const ok = await onSave(phrase);
    setSaving(false);
    setNote(ok ? u.saved : u.saveFailed);
  }

  return (
    <View>
      <View style={shared.actions}>
        <SmallAction icon="copy-outline" label={u.copy} onPress={() => void copy()} />
        {onSave && <SmallAction icon={saved ? "bookmark" : "bookmark-outline"} label={saved ? u.saved : u.save}
          active={saved} disabled={saving || saved} onPress={() => void save()} />}
        <SmallAction icon="expand-outline" label={u.show} onPress={onShow} />
      </View>
      {note ? <Text accessibilityLiveRegion="polite" style={shared.note}>{note}</Text> : null}
    </View>
  );
}

export function ResultCard({ locale, phrase, sourceLabel, saved, onSave, onShow, emphasis = "translation" }: {
  locale: Locale;
  phrase: PhraseInput;
  sourceLabel: string;
  saved: boolean;
  onSave?: (phrase: PhraseInput) => Promise<boolean>;
  onShow: () => void;
  emphasis?: "translation" | "quiet";
}) {
  const t = messages[locale];
  const names = languageNames[locale];
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      <View style={styles.resultLine}>
        <Text style={styles.label}>{sourceLabel} · {names[phrase.sourceLanguage]}</Text>
        <Text selectable style={styles.source}>{phrase.sourceText}</Text>
      </View>
      <View style={styles.resultLine}>
        <Text style={styles.label}>{names[phrase.targetLanguage]}</Text>
        <Text selectable style={emphasis === "translation" ? shared.translationLarge : styles.translation}>{phrase.translation}</Text>
      </View>
      <View style={[styles.guide, shared.guideStrong]}>
        <Text style={styles.guideLabel}>{t.pronunciation}</Text>
        <Text selectable style={shared.guideLarge}>{phrase.sprechschrift}</Text>
      </View>
      <PhraseActions locale={locale} phrase={phrase} saved={saved} onSave={onSave} onShow={onShow} />
    </View>
  );
}

/** Full-screen view to hold up to the other person. */
export function BigTextModal({ locale, phrase, onClose }: { locale: Locale; phrase: PhraseInput | null; onClose: () => void }) {
  const t = messages[locale];
  const u = uiCopy(locale);
  const names = languageNames[locale];
  return (
    <Modal visible={Boolean(phrase)} statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose} supportedOrientations={["portrait", "landscape"]}>
      {phrase && <StatusBar style="light" />}
      <SafeAreaView style={shared.bigFrame}>
        {phrase && (
          <ScrollView contentContainerStyle={shared.bigContent}>
            <Pressable accessibilityRole="button" accessibilityLabel={u.close} onPress={onClose} style={shared.bigClose}>
              <Ionicons name="close" size={26} color={colors.surface} />
              <Text style={shared.bigCloseLabel}>{u.close}</Text>
            </Pressable>
            <Text style={shared.bigLanguage}>{names[phrase.targetLanguage]}</Text>
            <Text selectable accessibilityRole="header" style={shared.bigText}>{phrase.translation}</Text>
            <Text style={shared.bigLanguage}>{t.pronunciation}</Text>
            <Text selectable style={shared.bigGuide}>{phrase.sprechschrift}</Text>
            <Text style={shared.bigSource}>{names[phrase.sourceLanguage]}: {phrase.sourceText}</Text>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

export function Busy({ label }: { label: string }) {
  return (
    <View style={shared.busy} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.teal} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export const shared = StyleSheet.create({
  back: { flexDirection: "row", marginTop: 16 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  action: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  activeAction: { borderColor: colors.teal, backgroundColor: colors.tint },
  actionLabel: { fontSize: 14, fontWeight: "700" },
  note: { marginTop: 6, color: colors.muted, fontSize: 13 },
  translationLarge: { marginTop: 4, color: colors.ink, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  guideStrong: { borderLeftWidth: 4, borderLeftColor: colors.teal },
  guideLarge: { marginTop: 5, color: colors.ink, fontSize: 24, lineHeight: 33, fontWeight: "800", letterSpacing: 0.3 },
  bigFrame: { flex: 1, backgroundColor: colors.ink },
  bigContent: { flexGrow: 1, padding: 24, paddingTop: 68, gap: 10, justifyContent: "center" },
  bigClose: { position: "absolute", top: 8, right: 8, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12 },
  bigCloseLabel: { color: colors.surface, fontSize: 15, fontWeight: "700" },
  bigLanguage: { marginTop: 18, color: "#9fd3c7", fontSize: 14, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  bigText: { color: colors.surface, fontSize: 40, lineHeight: 50, fontWeight: "800" },
  bigGuide: { color: "#e7f4ef", fontSize: 28, lineHeight: 38, fontWeight: "700" },
  bigSource: { marginTop: 24, color: "#b9cfc8", fontSize: 15, lineHeight: 21 },
  busy: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
});
