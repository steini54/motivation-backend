import { createServer } from "node:http";
import { isIP } from "node:net";
import { createAccountPage } from "./account-page.mjs";
import { ApiError, isAudioFormat, languageNames } from "./provider.mjs";
import { serveWeb } from "./web.mjs";

const MAX_TEXT_LENGTH = 500;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MAX_BODY_BYTES = Math.ceil(MAX_AUDIO_BYTES / 3) * 4 + 2048;
const localWebOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function productionLimits(dailyCalls) {
  const clients = new Map();
  let minute = -1;
  let day = -1;
  let calls = 0;
  let active = 0;

  return {
    acquire(request, cost) {
      const now = Date.now();
      const currentMinute = Math.floor(now / MINUTE);
      const currentDay = Math.floor(now / DAY);
      if (currentMinute !== minute) {
        minute = currentMinute;
        clients.clear();
      }
      if (currentDay !== day) {
        day = currentDay;
        calls = 0;
      }
      const forwarded = request.headers["x-real-ip"];
      const client = typeof forwarded === "string" && isIP(forwarded)
        ? forwarded
        : request.socket.remoteAddress;
      const clientCalls = clients.get(client) ?? 0;
      if (active >= 6 || clientCalls + cost > 24 || calls + cost > dailyCalls) {
        throw new ApiError(429, "provider_busy", "Translation service is busy.");
      }
      clients.set(client, clientCalls + cost);
      calls += cost;
      active += 1;
      return () => { active -= 1; };
    },
  };
}

function reply(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

async function readRaw(request, maxBytes) {
  if (Number(request.headers["content-length"]) > maxBytes) {
    throw new ApiError(413, "payload_too_large", "The request is too large.");
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBytes) throw new ApiError(413, "payload_too_large", "The request is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readBody(request) {
  if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    throw new ApiError(415, "invalid_request", "Send a JSON request.");
  }
  const raw = await readRaw(request, MAX_BODY_BYTES);
  try {
    const data = JSON.parse(raw.toString("utf8"));
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // Use the same client error for invalid JSON and non-object bodies.
  }
  throw new ApiError(400, "invalid_request", "The request body must be a JSON object.");
}

function validatePair(source, target) {
  if (
    typeof source !== "string" || typeof target !== "string" ||
    !Object.hasOwn(languageNames, source) || !Object.hasOwn(languageNames, target) ||
    source === target || (source !== "de" && target !== "de")
  ) {
    throw new ApiError(400, "invalid_pair", "Choose German and Italian, French, or English.");
  }
}

function phrase(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new ApiError(400, "empty_text", "Enter a short phrase.");
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_TEXT_LENGTH) {
    throw new ApiError(400, "text_too_long", `Use up to ${MAX_TEXT_LENGTH} characters.`);
  }
  return trimmed;
}

function readAudio(base64, format) {
  if (!isAudioFormat(format) || typeof base64 !== "string" || !base64.length) {
    throw new ApiError(400, "invalid_audio", "The request needs a supported recording.");
  }
  const bytes = Buffer.from(base64, "base64");
  if (!bytes.length || bytes.toString("base64") !== base64) {
    throw new ApiError(400, "invalid_audio", "The recording is invalid.");
  }
  if (bytes.length > MAX_AUDIO_BYTES) {
    throw new ApiError(413, "payload_too_large", "The recording is too large.");
  }
  return bytes;
}

const accessRoutes = new Map([
  ["/v1/access", "status"],
  ["/v1/billing/checkout", "checkout"],
  ["/v1/billing/portal", "portal"],
  ["/v1/billing/webhook", "webhook"],
]);

export function createTranslationServer(provider, webOrigin, { dailyCalls, accountConfig, access } = {}) {
  const limits = Number.isSafeInteger(dailyCalls) && dailyCalls > 0 ? productionLimits(dailyCalls) : null;
  const accountPage = createAccountPage(accountConfig);
  return createServer({ requestTimeout: 20000 }, async (request, response) => {
    if (accountPage(request, response)) return;
    if (await serveWeb(request, response)) return;
    const origin = request.headers.origin;
    if (origin) {
      if (origin !== webOrigin && !localWebOrigin.test(origin)) {
        reply(response, 403, { error: { code: "origin_denied", message: "This origin cannot use the API." } });
        return;
      }
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Vary", "Origin");
    }
    const accessRoute = accessRoutes.get(request.url);
    if (request.method === "OPTIONS" && (request.url === "/v1/translate" || accessRoute)) {
      response.writeHead(204, {
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-VELYX-Guest",
      });
      response.end();
      return;
    }
    if (request.method === "GET" && request.url === "/health") {
      reply(response, 200, { status: "ok", providerConfigured: provider.configured });
      return;
    }
    if (request.method === "GET" && request.url === "/ready") {
      reply(response, provider.configured ? 200 : 503, {
        status: provider.configured ? "ready" : "not_ready",
        accessConfigured: Boolean(access),
        billingConfigured: Boolean(access?.billingConfigured),
        nativeBillingConfigured: Boolean(access?.nativeBillingConfigured),
      });
      return;
    }
    if (accessRoute) {
      try {
        if (!access) throw new ApiError(503, "access_unavailable", "Access is not configured.");
        let result;
        if (accessRoute === "status" && request.method === "GET") result = await access.status(request);
        else if (accessRoute === "webhook" && request.method === "POST") {
          const raw = await readRaw(request, 256 * 1024);
          result = await access.webhook(raw, request.headers["stripe-signature"]);
        } else if ((accessRoute === "checkout" || accessRoute === "portal") && request.method === "POST") {
          result = await access.billingLink(request, accessRoute);
        } else throw new ApiError(405, "invalid_request", "Method not allowed.");
        reply(response, 200, result);
      } catch (error) {
        if (response.destroyed) return;
        if (!(error instanceof ApiError)) console.error("VELYX access route failed", accessRoute, error?.name);
        const failure = error instanceof ApiError ? error : new ApiError(503, "access_unavailable", "Try again.");
        reply(response, failure.status, { error: { code: failure.code, message: failure.message } });
      }
      return;
    }
    if (request.method !== "POST" || request.url !== "/v1/translate") {
      reply(response, 404, { error: { code: "not_found", message: "Route not found." } });
      return;
    }

    const cancellation = new AbortController();
    response.once("close", () => cancellation.abort());
    let release;
    let reserving;
    let committed = false;
    try {
      const data = await readBody(request);
      const { sourceLanguage, targetLanguage, mode } = data;
      validatePair(sourceLanguage, targetLanguage);
      let sourceText;
      let audio;
      if (mode === "text") {
        sourceText = phrase(data.text);
      } else if (mode === "voice") {
        audio = readAudio(data.audioBase64, data.format);
      } else {
        throw new ApiError(400, "invalid_request", "Choose text or voice input.");
      }
      // The quota check and the model call run side by side; a refused quota cancels the model call.
      if (access) {
        reserving = access.reserve(request, sourceLanguage === "de" ? targetLanguage : sourceLanguage);
        reserving.catch(() => undefined);
      }
      release = limits?.acquire(request, audio ? 2 : 1);
      const work = audio
        ? provider.translateSpeech(audio, data.format, sourceLanguage, targetLanguage, cancellation.signal)
        : provider.translate(sourceText, sourceLanguage, targetLanguage, cancellation.signal);
      work.catch(() => undefined);
      const reservation = await reserving;
      const { transcript, ...result } = await work;
      if (audio) sourceText = phrase(transcript);
      if (!response.destroyed) {
        if (reservation?.id) await access.commit(reservation.id);
        committed = true;
        if (!response.destroyed) reply(response, 200, { sourceLanguage, targetLanguage, sourceText, ...result });
      }
    } catch (error) {
      if (response.destroyed) return;
      const failure = error instanceof ApiError
        ? error
        : new ApiError(500, "server_error", "Unable to translate right now.");
      reply(response, failure.status, { error: { code: failure.code, message: failure.message } });
    } finally {
      release?.();
      cancellation.abort();
      if (reserving && !committed) {
        const held = await reserving.catch(() => undefined);
        if (held?.id) await access.release(held.id).catch(() => console.error("VELYX trial reservation expired or could not be released"));
      }
    }
  });
}
