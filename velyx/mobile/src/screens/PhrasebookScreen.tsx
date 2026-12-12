import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import type { PartnerLanguage } from "../api";
import { BackButton, BigTextModal, PhraseActions, SmallAction } from "../components";
import { languageNames, messages, type Locale } from "../i18n";
import { packIcons, packIds, packs, type PackId } from "../phrasePacks";
import { sortPhrases, type Phrasebook, type PhraseInput, type SavedPhrase } from "../phrasebook";
import { uiCopy } from "../uiCopy";
import { colors, styles } from "../styles";

type PhraseView = { kind: "list" } | { kind: "pack"; pack: PackId } | { kind: "saved"; id: string } | { kind: "packPhrase"; pack: PackId; index: number };
const partners: PartnerLanguage[] = ["it", "fr", "en"];

export function PhrasebookScreen({ locale, phrasebook, active, goTranslate }: {
  locale: Locale; phrasebook: Phrasebook; active: boolean; goTranslate: () => void;
}) {
  const t = messages[locale];
  const u = uiCopy(locale);
  const names = languageNames[locale];
  const [section, setSection] = useState<"saved" | "situations">("saved");
  const [view, setView] = useState<PhraseView>({ kind: "list" });
  const [partner, setPartner] = useState<PartnerLanguage>("it");
  const [shown, setShown] = useState<PhraseInput | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [problem, setProblem] = useState("");
  const packTitles: Record<PackId, string> = { cafe: u.packCafe, hotel: u.packHotel, transport: u.packTransport };

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // Each view starts at its top, not where the previous list was scrolled to.
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [view, section]);

  // Android back closes a detail view before leaving the tab.
  useEffect(() => {
    if (!active || view.kind === "list") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [active, view]);

  function goBack() {
    setConfirmDelete(false);
    setProblem("");
    setView(view.kind === "packPhrase" ? { kind: "pack", pack: view.pack } : { kind: "list" });
  }

  function packPhrase(pack: PackId, index: number): PhraseInput {
    const line = packs[pack][index];
    return { sourceLanguage: "de", targetLanguage: partner, sourceText: line.de, translation: line[partner].text,
      sprechschrift: line[partner].sprechschrift, origin: "pack" };
  }

  async function run(action: Promise<boolean>, onSuccess?: () => void) {
    setProblem("");
    if (await action) onSuccess?.();
    else setProblem(u.saveFailed);
  }

  function detail(phrase: PhraseInput, saved?: SavedPhrase) {
    return (
      <View style={local.detail}>
        <Text style={styles.label}>{names[phrase.sourceLanguage]}</Text>
        <Text selectable style={styles.source}>{phrase.sourceText}</Text>
        <Text style={[styles.label, local.gap]}>{names[phrase.targetLanguage]}</Text>
        <Text selectable style={local.translation}>{phrase.translation}</Text>
        <View style={[styles.guide, local.guide]}>
          <Text style={styles.guideLabel}>{t.pronunciation}</Text>
          <Text selectable style={local.guideText}>{phrase.sprechschrift}</Text>
        </View>
        <PhraseActions key={saved?.id ?? `${phrase.targetLanguage}:${phrase.sourceText}`} locale={locale} phrase={phrase} saved={saved ? true : phrasebook.isSaved(phrase)}
          onSave={saved ? undefined : phrasebook.save} onShow={() => setShown(phrase)} />
        {saved && (
          <View style={local.manage}>
            <SmallAction icon={saved.pinned ? "pin" : "pin-outline"} label={saved.pinned ? u.unpin : u.pin} active={saved.pinned}
              onPress={() => void run(phrasebook.togglePin(saved.id))} />
            <SmallAction icon="trash-outline" danger label={confirmDelete ? u.removeConfirm : u.remove}
              onPress={() => {
                if (!confirmDelete) { setConfirmDelete(true); return; }
                void run(phrasebook.remove(saved.id), () => { setConfirmDelete(false); setView({ kind: "list" }); });
              }} />
          </View>
        )}
        {problem ? <Text accessibilityRole="alert" style={styles.errorText}>{problem}</Text> : null}
      </View>
    );
  }

  function row(key: string, title: string, subtitle: string, onPress: () => void, pinned = false) {
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`} onPress={onPress}
        style={({ pressed }) => [local.row, pressed && styles.pressed]}>
        <View style={local.rowText}>
          <Text style={local.rowTitle} numberOfLines={2}>{title}</Text>
          <Text style={styles.label} numberOfLines={2}>{subtitle}</Text>
        </View>
        {pinned && <Ionicons name="pin" size={16} color={colors.teal} accessibilityLabel={u.pinned} />}
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>
    );
  }

  let body;
  if (view.kind === "saved") {
    const saved = phrasebook.entries.find((entry) => entry.id === view.id);
    body = saved ? detail(saved, saved) : null;
  } else if (view.kind === "packPhrase") {
    body = detail(packPhrase(view.pack, view.index));
  } else if (view.kind === "pack") {
    body = (
      <>
        <Text style={local.packMeta}>{u.phrasesCount.replace("{count}", String(packs[view.pack].length))}</Text>
        {packs[view.pack].map((line, index) => row(`${view.pack}-${index}`, line.de, line[partner].text,
          () => setView({ kind: "packPhrase", pack: view.pack, index })))}
      </>
    );
  } else if (section === "saved") {
    const sorted = sortPhrases(phrasebook.entries);
    body = !phrasebook.ready ? <ActivityIndicator color={colors.teal} style={local.gap} />
      : phrasebook.failed && !sorted.length ? <Text accessibilityRole="alert" style={[styles.errorText, local.gap]}>{u.loadFailed}</Text>
      : !sorted.length ? (
        <View style={local.empty}>
          <Ionicons name="bookmark-outline" size={28} color={colors.teal} />
          <Text style={styles.consentText}>{u.emptySaved}</Text>
          <Pressable accessibilityRole="button" onPress={goTranslate} style={styles.primary}>
            <Text style={styles.primaryLabel}>{u.goTranslate}</Text>
          </Pressable>
        </View>
      ) : sorted.map((entry) => row(entry.id, entry.translation,
        `${names[entry.sourceLanguage]} → ${names[entry.targetLanguage]} · ${entry.sourceText}`,
        () => setView({ kind: "saved", id: entry.id }), entry.pinned));
  } else {
    body = (
      <>
        <Text style={[styles.label, local.gap]}>{u.phrasesFor.replace("{language}", names[partner])}</Text>
        <View style={local.partners}>
          {partners.map((language) => (
            <SmallAction key={language} icon={language === partner ? "checkmark" : "language-outline"} label={names[language]}
              active={language === partner} onPress={() => setPartner(language)} />
          ))}
        </View>
        {packIds.map((pack) => (
          <Pressable key={pack} accessibilityRole="button" accessibilityLabel={packTitles[pack]}
            onPress={() => setView({ kind: "pack", pack })} style={({ pressed }) => [local.pack, pressed && styles.pressed]}>
            <Ionicons name={packIcons[pack]} size={24} color={colors.teal} />
            <View style={local.rowText}>
              <Text style={local.rowTitle}>{packTitles[pack]}</Text>
              <Text style={styles.label}>{names.de} → {names[partner]} · {u.phrasesCount.replace("{count}", String(packs[pack].length))}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </>
    );
  }

  const title = view.kind === "pack" || view.kind === "packPhrase" ? packTitles[view.pack] : u.tabPhrasebook;
  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
        {view.kind !== "list" && <BackButton label={u.back} onPress={goBack} />}
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {view.kind === "list" && (
          <View style={styles.modes} accessibilityRole="tablist">
            {(["saved", "situations"] as const).map((option) => (
              <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected: section === option }}
                onPress={() => setSection(option)} style={({ pressed }) => [styles.mode, section === option && styles.activeMode, pressed && styles.pressed]}>
                <Text style={[styles.modeLabel, section === option && styles.activeModeLabel]}>{option === "saved" ? u.savedTab : u.situations}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {phrasebook.offline && section === "saved" && <Text accessibilityLiveRegion="polite" style={[styles.label, local.packMeta]}>{u.offlineCopy}</Text>}
        {body}
      </View>
      <BigTextModal locale={locale} phrase={shown} onClose={() => setShown(null)} />
    </ScrollView>
  );
}

const local = StyleSheet.create({
  gap: { marginTop: 12 },
  detail: { padding: 16, gap: 4, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  translation: { color: colors.ink, fontSize: 26, lineHeight: 34, fontWeight: "800" },
  guide: { marginTop: 10, borderLeftWidth: 4, borderLeftColor: colors.teal },
  guideText: { marginTop: 5, color: colors.ink, fontSize: 23, lineHeight: 31, fontWeight: "800" },
  manage: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  row: { minHeight: 64, marginTop: 8, padding: 14, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 13, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  rowText: { flex: 1, gap: 3 },
  rowTitle: { color: colors.ink, fontSize: 16, fontWeight: "700", lineHeight: 22 },
  empty: { marginTop: 14, padding: 18, gap: 12, alignItems: "flex-start", borderRadius: 16, backgroundColor: colors.tint },
  partners: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4, marginBottom: 6 },
  pack: { minHeight: 72, marginTop: 10, padding: 16, flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  packMeta: { marginBottom: 4, color: colors.muted, fontSize: 13 },
});
