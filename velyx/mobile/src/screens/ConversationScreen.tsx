import { useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { MAX_RECORD_SECONDS, MAX_TEXT_LENGTH, type Language, type LanguagePair, type PartnerLanguage, type TranslationRequest } from "../api";
import { BigTextModal, ErrorBox, errorText, LanguagePairPicker, ModeToggle, PhraseActions, ResultCard, SmallAction, type InputMode } from "../components";
import { helpIds, helpPhrases, type HelpId } from "../phrasePacks";
import { languageNames, messages, type Locale } from "../i18n";
import type { Phrasebook, PhraseInput } from "../phrasebook";
import { runTranslation } from "../translation";
import { uiCopy } from "../uiCopy";
import type { VoiceInput } from "../useVoiceInput";
import { colors, styles } from "../styles";
import { ConsentCard } from "./ConsentCard";

type Speaker = "me" | "partner";
type Turn = {
  id: number;
  speaker: Speaker;
  status: "pending" | "done" | "error";
  phrase?: PhraseInput;
  error?: string;
  request?: TranslationRequest;
};
const VOICE_PREFIX = "conversation:";

function direction(pair: LanguagePair, speaker: Speaker): LanguagePair {
  return speaker === "me" ? pair : { sourceLanguage: pair.targetLanguage, targetLanguage: pair.sourceLanguage };
}

export function ConversationScreen({ locale, accessToken, voice, phrasebook, aiConsent, onConsent, openPaywall }: {
  locale: Locale;
  accessToken?: string;
  voice: VoiceInput;
  phrasebook: Phrasebook;
  aiConsent: boolean;
  onConsent: () => void;
  openPaywall: (exhausted: boolean) => void;
}) {
  const t = messages[locale];
  const u = uiCopy(locale);
  const names = languageNames[locale];
  // sourceLanguage = my language, targetLanguage = the other person's language.
  const [pair, setPair] = useState<LanguagePair>({ sourceLanguage: "de", targetLanguage: "it" });
  const [mode, setMode] = useState<InputMode>("voice");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [typing, setTyping] = useState<Speaker | null>(null);
  const [text, setText] = useState("");
  const [micError, setMicError] = useState<"micPermission" | "micError" | null>(null);
  const [shown, setShown] = useState<PhraseInput | null>(null);
  const nextId = useRef(1);
  const pending = useRef<number | null>(null);
  const recordingSpeaker = voice.owner?.startsWith(VOICE_PREFIX) ? voice.owner.slice(VOICE_PREFIX.length) as Speaker : null;
  const otherRecording = Boolean(voice.owner) && !recordingSpeaker;
  const translating = turns.some((turn) => turn.status === "pending");
  const busy = translating || Boolean(recordingSpeaker) || otherRecording;

  function updateTurn(id: number, change: Partial<Turn>) {
    setTurns((list) => list.map((turn) => turn.id === id ? { ...turn, ...change } : turn));
  }

  async function sendTurn(id: number, request: TranslationRequest) {
    // Only one request at a time, and the answer is written to the turn that sent it.
    pending.current = id;
    updateTurn(id, { status: "pending", error: undefined, request });
    const outcome = await runTranslation(request, accessToken);
    pending.current = null;
    if (outcome.kind === "result") {
      updateTurn(id, { status: "done", request: undefined, phrase: { ...outcome.result, origin: "conversation" } });
    } else if (outcome.kind === "paywall") {
      updateTurn(id, { status: "error", error: outcome.exhausted ? "trial_exhausted" : "sign_in_required" });
      openPaywall(outcome.exhausted);
    } else {
      updateTurn(id, { status: "error", error: outcome.code, request: outcome.retryable ? request : undefined });
    }
  }

  function addTurn(speaker: Speaker, request: TranslationRequest) {
    const id = nextId.current++;
    setTurns((list) => [...list, { id, speaker, status: "pending", request }]);
    void sendTurn(id, request);
  }

  async function pressSpeaker(speaker: Speaker) {
    if (!aiConsent || translating || otherRecording) return;
    setMicError(null);
    if (mode === "text") {
      setTyping(speaker);
      setText("");
      return;
    }
    if (recordingSpeaker === speaker) {
      await voice.stop();
      return;
    }
    if (recordingSpeaker) return;
    const route = direction(pair, speaker);
    const status = await voice.start(VOICE_PREFIX + speaker, (outcome) => {
      if ("error" in outcome) {
        const id = nextId.current++;
        setTurns((list) => [...list, { id, speaker, status: "error", error: outcome.error }]);
        return;
      }
      addTurn(speaker, { ...route, ...outcome.recording, mode: "voice" });
    });
    if (status === "micPermission" || status === "micError") setMicError(status);
  }

  function submitText() {
    if (!typing || !text.trim() || translating) return;
    Keyboard.dismiss();
    addTurn(typing, { ...direction(pair, typing), mode: "text", text: text.trim() });
    setTyping(null);
    setText("");
  }

  function addHelp(help: HelpId) {
    const line = helpPhrases[help];
    const mine = pair.sourceLanguage;
    const theirs = pair.targetLanguage;
    const phrase: PhraseInput = mine === "de"
      ? { sourceLanguage: "de", targetLanguage: theirs, sourceText: line.de, translation: line[theirs as PartnerLanguage].text,
        sprechschrift: line[theirs as PartnerLanguage].sprechschrift, origin: "conversation" }
      : { sourceLanguage: mine, targetLanguage: "de", sourceText: line[mine as PartnerLanguage].text, translation: line.de,
        sprechschrift: line.deFor[mine as PartnerLanguage], origin: "conversation" };
    const id = nextId.current++;
    setTurns((list) => [...list, { id, speaker: "me", status: "done", phrase }]);
  }

  const latest = turns[turns.length - 1];
  const earlier = turns.slice(0, -1).reverse();
  const helpLabels: Record<HelpId, string> = { repeat: u.helpRepeat, slower: u.helpSlower, write: u.helpWrite };

  function speakerButton(speaker: Speaker) {
    const route = direction(pair, speaker);
    const recordingThis = recordingSpeaker === speaker;
    const disabled = !aiConsent || translating || otherRecording || (Boolean(recordingSpeaker) && !recordingThis);
    const label = recordingThis ? u.stopTurn : speaker === "me" ? u.iSpeak : u.partnerSpeaks;
    return (
      <Pressable key={speaker} accessibilityRole="button" accessibilityState={{ disabled, selected: typing === speaker }}
        accessibilityLabel={`${label}, ${names[route.sourceLanguage]} → ${names[route.targetLanguage]}`}
        disabled={disabled} onPress={() => void pressSpeaker(speaker)}
        style={({ pressed }) => [local.speaker, speaker === "partner" && local.partnerSpeaker, recordingThis && local.recordingSpeaker,
          typing === speaker && local.typingSpeaker, disabled && styles.disabled, pressed && styles.pressed]}>
        <Ionicons name={recordingThis ? "stop" : mode === "voice" ? "mic" : "create"} size={26}
          color={speaker === "me" || recordingThis ? colors.surface : colors.teal} />
        <Text style={[local.speakerLabel, speaker === "partner" && !recordingThis && local.partnerLabel]}>{label}</Text>
        <Text style={[local.route, speaker === "partner" && !recordingThis && local.partnerRoute]}>
          {names[route.sourceLanguage]} → {names[route.targetLanguage]}
        </Text>
      </Pressable>
    );
  }

  function renderTurn(turn: Turn, prominent: boolean) {
    const who = turn.speaker === "me" ? u.you : u.partner;
    if (turn.status === "pending") return <View key={turn.id} style={local.turn}><Text style={styles.label}>{who}</Text><View style={local.pendingRow}><ActivityIndicator color={colors.teal} /><Text style={styles.label}>{u.translatingTurn}</Text></View></View>;
    if (turn.status === "error" || !turn.phrase) {
      const retry = turn.request && aiConsent && !translating ? () => { if (turn.request) void sendTurn(turn.id, turn.request); } : undefined;
      return <View key={turn.id} style={local.turn}><Text style={styles.label}>{who}</Text>
        <ErrorBox message={`${u.turnFailed} ${errorText(locale, { code: turn.error ?? "server_error" })}`} retryLabel={t.retry} onRetry={retry} /></View>;
    }
    const phrase = turn.phrase;
    if (prominent && turn.speaker === "me") {
      return <ResultCard key={turn.id} locale={locale} phrase={phrase} sourceLabel={who} saved={phrasebook.isSaved(phrase)}
        onSave={phrasebook.save} onShow={() => setShown(phrase)} />;
    }
    return (
      <View key={turn.id} style={[local.turn, prominent && local.prominent]}>
        <Text style={styles.label}>{who} · {names[phrase.sourceLanguage]}: {phrase.sourceText}</Text>
        <Text selectable style={prominent ? local.reply : local.compact}>{phrase.translation}</Text>
        <Text selectable style={local.guideSmall}>{t.pronunciation}: {phrase.sprechschrift}</Text>
        {prominent && <PhraseActions key={turn.id} locale={locale} phrase={phrase} saved={phrasebook.isSaved(phrase)}
          onSave={phrasebook.save} onShow={() => setShown(phrase)} />}
      </View>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
        <Text accessibilityRole="header" style={styles.title}>{u.tabConversation}</Text>
        <Text style={local.intro}>{u.conversationIntro}</Text>
        {!aiConsent && <ConsentCard locale={locale} onAgree={onConsent} />}
        <LanguagePairPicker locale={locale} pair={pair} disabled={busy} labels={[u.myLanguage, u.partnerLanguage]}
          onChange={(next: LanguagePair) => { if (!busy) { setPair(next); setTyping(null); } }} />
        <ModeToggle locale={locale} mode={mode} disabled={busy} onChange={(next) => {
          if (busy) return;
          Keyboard.dismiss();
          setTyping(null);
          setMode(next);
        }} />
        <View style={local.speakers}>{speakerButton("me")}{speakerButton("partner")}</View>
        {recordingSpeaker && <Text accessibilityLiveRegion="polite" style={styles.hint}>0:{String(voice.seconds).padStart(2, "0")} / 0:{MAX_RECORD_SECONDS}</Text>}
        {micError && <ErrorBox message={errorText(locale, { key: micError })} retryLabel={t.retry} />}

        {typing && (
          <View style={[styles.composer, local.typingBox]}>
            <Text style={styles.composerLabel}>{t.yourSentenceIn.replace("{language}", names[direction(pair, typing).sourceLanguage as Language])}</Text>
            <TextInput accessibilityLabel={u.typeTurn} autoFocus multiline maxLength={MAX_TEXT_LENGTH} editable={!translating}
              placeholder={t.enterSentence} placeholderTextColor={colors.muted} value={text} onChangeText={setText} style={styles.input} />
            <View style={styles.composerActions}>
              <SmallAction icon="close" label={u.cancel} onPress={() => { setTyping(null); Keyboard.dismiss(); }} />
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !text.trim() || translating }}
                disabled={!text.trim() || translating} onPress={submitText}
                style={({ pressed }) => [styles.primary, (!text.trim() || translating) && styles.disabled, pressed && styles.pressed]}>
                <Text style={styles.primaryLabel}>{u.sendTurn}</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Text style={[styles.composerLabel, local.section]}>{u.helpPhrases}</Text>
        <View style={local.helpRow}>
          {helpIds.map((help) => (
            <SmallAction key={help} icon="chatbubble-ellipses-outline" label={helpLabels[help]} disabled={busy} onPress={() => addHelp(help)} />
          ))}
        </View>

        {latest ? renderTurn(latest, true) : <Text style={local.empty}>{u.emptyConversation}</Text>}
        {earlier.length > 0 && (
          <>
            <Text style={[styles.composerLabel, local.section]}>{u.earlier}</Text>
            {earlier.map((turn) => renderTurn(turn, false))}
          </>
        )}
        {turns.length > 0 && (
          <View style={local.restart}>
            <SmallAction icon="refresh" label={u.restart} disabled={busy} onPress={() => { setTurns([]); setTyping(null); }} />
          </View>
        )}
      </View>
      <BigTextModal locale={locale} phrase={shown} onClose={() => setShown(null)} />
    </ScrollView>
  );
}

const local = StyleSheet.create({
  intro: { marginTop: -6, marginBottom: 14, color: colors.muted, fontSize: 14, lineHeight: 20 },
  speakers: { flexDirection: "row", gap: 10 },
  speaker: { flex: 1, minHeight: 118, padding: 14, gap: 5, borderRadius: 18, backgroundColor: colors.teal, justifyContent: "center" },
  partnerSpeaker: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.teal },
  recordingSpeaker: { backgroundColor: colors.error, borderColor: colors.error },
  typingSpeaker: { borderWidth: 3, borderColor: colors.ink },
  speakerLabel: { color: colors.surface, fontSize: 17, fontWeight: "800" },
  partnerLabel: { color: colors.teal },
  route: { color: "#d8eee7", fontSize: 13, fontWeight: "600" },
  partnerRoute: { color: colors.muted },
  typingBox: { marginTop: 12 },
  section: { marginTop: 20, marginBottom: 2 },
  helpRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  turn: { marginTop: 14, padding: 14, gap: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.surface },
  prominent: { borderColor: colors.teal, borderWidth: 2 },
  reply: { color: colors.ink, fontSize: 25, lineHeight: 33, fontWeight: "800" },
  compact: { color: colors.ink, fontSize: 17, lineHeight: 24, fontWeight: "700" },
  guideSmall: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  pendingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  empty: { marginTop: 18, color: colors.muted, fontSize: 14, lineHeight: 20 },
  restart: { marginTop: 18, alignItems: "flex-start" },
});
