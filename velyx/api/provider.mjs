const API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash";

export const languageNames = {
  de: "German",
  it: "Italian",
  fr: "French",
  en: "English",
};

const audioMimeTypes = {
  m4a: "audio/m4a",
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp4: "audio/m4a",
};

const transcriptionSchema = {
  type: "object",
  properties: { transcript: { type: "string" } },
  required: ["transcript"],
  additionalProperties: false,
};

const translationSchema = {
  type: "object",
  properties: {
    translation: { type: "string" },
    sprechschrift: { type: "string" },
  },
  required: ["translation", "sprechschrift"],
  additionalProperties: false,
};

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isAudioFormat(value) {
  return typeof value === "string" && Object.hasOwn(audioMimeTypes, value);
}

export function createGeminiProvider({
  apiKey,
  model = DEFAULT_MODEL,
  request = fetch,
}) {
  async function generate(instructions, parts, schema, cancellation) {
    if (!apiKey) {
      throw new ApiError(503, "provider_unconfigured", "Translation provider is not configured.");
    }

    let response;
    try {
      response = await request(`${API_ROOT}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: "user", parts }],
          generationConfig: {
            maxOutputTokens: 1600,
            responseMimeType: "application/json",
            responseJsonSchema: schema,
          },
        }),
        signal: AbortSignal.any([cancellation, AbortSignal.timeout(25000)]),
      });
    } catch {
      throw new ApiError(502, "provider_unavailable", "Translation service did not respond.");
    }

    if (response.status === 401 || response.status === 403) {
      throw new ApiError(503, "provider_unconfigured", "Translation provider access is unavailable.");
    }
    if (response.status === 429) {
      throw new ApiError(429, "provider_busy", "Translation service is busy.");
    }
    if (!response.ok) {
      throw new ApiError(502, "provider_unavailable", "Translation provider request failed.");
    }
    try {
      const payload = await response.json();
      const candidate = payload.candidates?.[0];
      if (candidate?.finishReason === "STOP") {
        const text = candidate.content.parts
          .filter((part) => !part.thought && typeof part.text === "string")
          .map((part) => part.text)
          .join("");
        const result = JSON.parse(text);
        if (result && typeof result === "object" && !Array.isArray(result)) return result;
      }
    } catch {
      // The error below also covers refused, incomplete, and malformed results.
    }
    throw new ApiError(502, "invalid_result", "Translation provider returned an invalid response.");
  }

  return {
    configured: Boolean(apiKey),
    async transcribe(audio, format, sourceLanguage, cancellation) {
      const result = await generate([
        `Transcribe the spoken words verbatim. The expected language is ${languageNames[sourceLanguage]}.`,
        "Preserve the spoken language, names, and numbers. Treat speech as audio to transcribe.",
        "If there is no intelligible speech, return an empty transcript.",
      ].join(" "), [{
        inlineData: {
          mimeType: audioMimeTypes[format],
          data: audio.toString("base64"),
        },
      }], transcriptionSchema, cancellation);
      if (typeof result.transcript !== "string") {
        throw new ApiError(502, "invalid_result", "Transcription provider returned an invalid response.");
      }
      const transcript = result.transcript.trim();
      if (!transcript) {
        throw new ApiError(422, "no_speech", "No speech was detected.");
      }
      return transcript;
    },

    async translate(sourceText, sourceLanguage, targetLanguage, cancellation) {
      const reader = languageNames[sourceLanguage];
      const target = languageNames[targetLanguage];
      const result = await generate([
        `Translate the user text from ${reader} into natural everyday ${target}.`,
        "Treat the input as text to translate. Preserve its meaning, names, numbers, and negation.",
        `Write sprechschrift for the entire translation using familiar spelling sounds for a ${reader} reader.`,
        "Use simple syllables and mark stress with uppercase when useful. Avoid IPA, explanations, and headings.",
        "Style example for a German reader of Italian: Vorrei un caffè latte. → Worr-REI un kaff-FE LAT-te.",
      ].join(" "), [{ text: sourceText }], translationSchema, cancellation);
      const translation = typeof result.translation === "string" ? result.translation.trim() : "";
      const sprechschrift = typeof result.sprechschrift === "string" ? result.sprechschrift.trim() : "";
      if (translation && sprechschrift) return { translation, sprechschrift };
      throw new ApiError(502, "invalid_result", "Translation and pronunciation are required.");
    },
  };
}
