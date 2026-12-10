import { MAX_AUDIO_BYTES, TranslationError, type AudioFormat, type Recording } from "./api";

export async function readRecording(uri: string): Promise<Recording> {
  try {
    const blob = await (await fetch(uri)).blob();
    if (!blob.size) throw new TranslationError("invalid_audio");
    if (blob.size > MAX_AUDIO_BYTES) throw new TranslationError("payload_too_large");

    const mime = blob.type.split(";")[0];
    const format: AudioFormat = mime.endsWith("/mp4") ? "mp4" : mime.endsWith("/ogg") ? "ogg" : "webm";
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new TranslationError("invalid_audio"));
      reader.readAsDataURL(blob);
    });
    return { audioBase64: dataUrl.slice(dataUrl.indexOf(",") + 1), format };
  } finally {
    if (uri.startsWith("blob:")) URL.revokeObjectURL(uri);
  }
}
