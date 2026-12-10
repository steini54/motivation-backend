import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { MAX_RECORD_SECONDS, MAX_TEXT_LENGTH, type LanguagePair, type TranslationRequest, type TranslationResult } from "../api";
import { BigTextModal, ErrorBox, errorText, LanguagePairPicker, ModeToggle, ResultCard, type InputMode } from "../components";
import { languageNames, messages, type Locale } from "../i18n";
import type { Phrasebook, PhraseInput } from "../phrasebook";
import { runTranslation } from "../translation";
import type { VoiceInput } from "../useVoiceInput";
import { colors, styles } from "../styles";
import { ConsentCard } from "./ConsentCard";

type ScreenError = { key: "micPermission" | "micError" } | { code: string };
const VOICE_OWNER = "translate";

export function TranslateScreen({ locale, accessToken, voice, phrasebook, aiConsent, onConsent, openPaywall }: {
  locale: Locale;
  accessToken?: string;
  voice: VoiceInput;
  phrasebook: Phrasebook;
  aiConsent: boolean;
  onConsent: () => void;
  openPaywall: (exhausted: boolean) => void;
}) {
  const t = messages[locale];
  const names = languageNames[locale];
  const [pair, setPair] = useState<LanguagePair>({ sourceLanguage: "de", targetLanguage: "it" });
  const [mode, setMode] = useState<InputMode>("voice");
  const [text, setText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [resultMode, setResultMode] = useState<InputMode>("voice");
  const [error, setError] = useState<ScreenError | null>(null);
  const [shown, setShown] = useState<PhraseInput | null>(null);
  const retryRequest = useRef<TranslationRequest | null>(null);
  const resultId = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const recording = voice.owner === VOICE_OWNER;
  const otherRecording = Boolean(voice.owner) && !recording;
  const busy = processing || recording;

  useEffect(() => {
    if (!result) return;
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    return () => cancelAnimationFrame(frame);
  }, [result]);

  function clearOutcome() {
    setResult(null);
    setError(null);
    retryRequest.current = null;
  }

  async function send(request: TranslationRequest) {
    retryRequest.current = null;
    setError(null);
    setResult(null);
    setProcessing(true);
    const outcome = await runTranslation(request, accessToken);
    setProcessing(false);
    if (outcome.kind === "result") {
      resultId.current += 1;
      setResultMode(request.mode);
      setResult(outcome.result);
    } else if (outcome.kind === "paywall") {
      if (request.mode === "text") retryRequest.current = request;
      openPaywall(outcome.exhausted);
    } else {
      if (outcome.retryable) retryRequest.current = request;
      setError({ code: outcome.code });
    }
  }

  async function toggleRecording() {
    if (!aiConsent || processing || otherRecording) return;
    if (recording) {
      setProcessing(true);
      await voice.stop();
      return;
    }
    clearOutcome();
    const status = await voice.start(VOICE_OWNER, (outcome) => {
      if ("error" in outcome) {
        setProcessing(false);
        setError({ code: outcome.error });
        return;
      }
      void send({ ...pair, ...outcome.recording, mode: "voice" });
    });
    if (status === "micPermission" || status === "micError") setError({ key: status });
  }

  function submitText() {
    if (!aiConsent || busy || !text.trim()) return;
    Keyboard.dismiss();
    void send({ ...pair, mode: "text", text: text.trim() });
  }

  const phrase: PhraseInput | null = result && {
    sourceLanguage: result.sourceLanguage,
    targetLanguage: result.targetLanguage,
    sourceText: result.sourceText,
    translation: result.translation,
    sprechschrift: result.sprechschrift,
    origin: "translate",
  };
  const voiceLabel = recording ? t.stop : processing ? t.processing : t.tapRecord;

  return (
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <View style={styles.masthead}><Text style={styles.wordmark}>VELYX</Text></View>
        <Text accessibilityRole="header" style={styles.title}>{t.translate}</Text>
        {!aiConsent && <ConsentCard locale={locale} onAgree={onConsent} />}

        <LanguagePairPicker locale={locale} pair={pair} disabled={busy} labels={[t.source, t.target]}
          onChange={(next) => {
            if (busy) return;
            if (next.sourceLanguage !== pair.sourceLanguage) setText("");
            setPair(next);
            clearOutcome();
          }} />
        <ModeToggle locale={locale} mode={mode} disabled={busy} onChange={(next) => {
          if (busy || next === mode) return;
          Keyboard.dismiss();
          setMode(next);
          setError(null);
        }} />

        {mode === "voice" ? (
          <View style={styles.voice}>
            <View style={styles.micRing}>
              <Pressable accessibilityRole="button" accessibilityLabel={recording ? t.stop : t.start}
                accessibilityState={{ disabled: !aiConsent || (processing && !recording) || otherRecording }}
                disabled={!aiConsent || (processing && !recording) || otherRecording} onPress={() => void toggleRecording()}
                style={({ pressed }) => [styles.mic, (!aiConsent || otherRecording) && styles.disabled, recording && styles.recording, pressed && styles.pressed]}>
                {processing && !recording
                  ? <ActivityIndicator color={colors.surface} />
                  : <Ionicons name={recording ? "stop" : "mic"} size={30} color={colors.surface} />}
              </Pressable>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.voiceLabel}>{voiceLabel}</Text>
            {recording && <Text style={styles.hint}>0:{String(voice.seconds).padStart(2, "0")} / 0:{MAX_RECORD_SECONDS}</Text>}
            {!busy && <Text style={styles.hint}>{t.prompt.replace("{language}", names[pair.sourceLanguage])}</Text>}
          </View>
        ) : (
          <View style={styles.composer}>
            <Text style={styles.composerLabel}>{t.yourSentenceIn.replace("{language}", names[pair.sourceLanguage])}</Text>
            <TextInput accessibilityLabel={t.yourSentenceIn.replace("{language}", names[pair.sourceLanguage])}
              editable={!busy} multiline maxLength={MAX_TEXT_LENGTH} placeholder={t.enterSentence}
              placeholderTextColor={colors.muted} value={text}
              onChangeText={(value) => {
                setText(value);
                setError(null);
              }}
              style={styles.input} />
            <View style={styles.composerActions}>
              <Text style={styles.label}>{text.length}/{MAX_TEXT_LENGTH}</Text>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !aiConsent || busy || !text.trim() }}
                disabled={!aiConsent || busy || !text.trim()} onPress={submitText}
                style={({ pressed }) => [styles.primary, (!aiConsent || busy || !text.trim()) && styles.disabled, pressed && styles.pressed]}>
                {processing ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.primaryLabel}>{t.translate}</Text>}
              </Pressable>
            </View>
          </View>
        )}

        {error && <ErrorBox message={errorText(locale, error)} retryLabel={t.retry}
          onRetry={retryRequest.current && aiConsent ? () => {
            const request = retryRequest.current;
            if (request && !busy) void send(request);
          } : undefined} />}

        {phrase && (
          <ResultCard key={resultId.current} locale={locale} phrase={phrase}
            sourceLabel={resultMode === "voice" ? t.youSaid : t.yourSentence}
            saved={phrasebook.isSaved(phrase)} onSave={phrasebook.save} onShow={() => setShown(phrase)} />
        )}
      </View>
      <BigTextModal locale={locale} phrase={shown} onClose={() => setShown(null)} />
    </ScrollView>
  );
}
