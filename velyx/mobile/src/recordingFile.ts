import { File } from "expo-file-system";

import { MAX_AUDIO_BYTES, TranslationError, type Recording } from "./api";

export async function readRecording(uri: string): Promise<Recording> {
  const file = new File(uri);
  try {
    if (!file.size) throw new TranslationError("invalid_audio");
    if (file.size > MAX_AUDIO_BYTES) throw new TranslationError("payload_too_large");
    return { audioBase64: await file.base64(), format: "m4a" };
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // A cache file can be removed by the operating system later.
    }
  }
}
