import { translate, TranslationError, type TranslationRequest, type TranslationResult } from "./api";

export type TranslationOutcome =
  | { kind: "result"; result: TranslationResult }
  | { kind: "paywall"; exhausted: boolean }
  | { kind: "error"; code: string; retryable: boolean };

const finalErrors = ["no_speech", "text_too_long", "invalid_audio", "payload_too_large"];

/** Shared by Translate and Conversation so both use the same API, quota, and paywall rules. */
export async function runTranslation(request: TranslationRequest, accessToken?: string): Promise<TranslationOutcome> {
  try {
    return { kind: "result", result: await translate(request, accessToken) };
  } catch (cause) {
    if (cause instanceof TranslationError) {
      if (cause.code === "trial_exhausted" || cause.code === "sign_in_required") {
        return { kind: "paywall", exhausted: cause.code === "trial_exhausted" };
      }
      return { kind: "error", code: cause.code, retryable: !finalErrors.includes(cause.code) };
    }
    return { kind: "error", code: "server_error", retryable: true };
  }
}
