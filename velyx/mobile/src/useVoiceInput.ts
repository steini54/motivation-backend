import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  type RecordingOptions,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { File } from "expo-file-system";

import { MAX_RECORD_SECONDS, TranslationError, type Recording } from "./api";
import { readRecording } from "./recordingFile";

/**
 * Speech needs far less than music quality: the model hears audio at 16 kHz mono anyway.
 * A 10-second phrase drops from ~160 KB to ~40 KB, so the upload finishes much sooner on mobile data.
 */
const SPEECH_RECORDING: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  web: { mimeType: "audio/webm", bitsPerSecond: 32000 },
};

export type VoiceOwner = string;
export type VoiceResult = { recording: Recording } | { error: string };
export type StartResult = "started" | "micPermission" | "micError" | "busy";

/**
 * One recorder for the whole app. A recording belongs to the owner that started it,
 * so a result can never reach another screen or conversation turn.
 */
export function useVoiceInput() {
  const recorder = useAudioRecorder(SPEECH_RECORDING);
  const state = useAudioRecorderState(recorder, 250);
  const [owner, setOwner] = useState<VoiceOwner | null>(null);
  const ownerRef = useRef<VoiceOwner | null>(null);
  const finish = useRef<((result: VoiceResult) => void) | null>(null);
  const autoStop = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preparing = useRef(false);

  function release() {
    if (autoStop.current) clearTimeout(autoStop.current);
    autoStop.current = null;
    ownerRef.current = null;
    finish.current = null;
    setOwner(null);
  }

  async function start(nextOwner: VoiceOwner, onFinish: (result: VoiceResult) => void): Promise<StartResult> {
    if (ownerRef.current || preparing.current) return "busy";
    preparing.current = true;
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) return "micPermission";
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      ownerRef.current = nextOwner;
      finish.current = onFinish;
      setOwner(nextOwner);
      autoStop.current = setTimeout(() => void stop(), MAX_RECORD_SECONDS * 1000);
      return "started";
    } catch {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      return "micError";
    } finally {
      preparing.current = false;
    }
  }

  async function stop() {
    const callback = finish.current;
    if (!ownerRef.current || !callback) return;
    release();
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      if (!recorder.uri) throw new TranslationError("invalid_audio");
      callback({ recording: await readRecording(recorder.uri) });
    } catch (cause) {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      callback({ error: cause instanceof TranslationError ? cause.code : "invalid_audio" });
    }
  }

  /** Stops without translating, e.g. when the user leaves the tab, and removes the temporary file. */
  async function cancel() {
    if (!ownerRef.current) return;
    release();
    try {
      await recorder.stop();
      if (recorder.uri) {
        const file = new File(recorder.uri);
        if (file.exists) file.delete();
      }
    } catch {
      // The recorder may already be stopped; the cache file is removed by the system later.
    } finally {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }

  useEffect(() => {
    if (!owner) return;
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") void stop();
    });
    return () => subscription.remove();
  }, [owner]);

  useEffect(() => () => {
    if (autoStop.current) clearTimeout(autoStop.current);
  }, []);

  const seconds = owner ? Math.min(MAX_RECORD_SECONDS, Math.floor(state.durationMillis / 1000)) : 0;
  return { owner, seconds, start, stop, cancel };
}

export type VoiceInput = ReturnType<typeof useVoiceInput>;
