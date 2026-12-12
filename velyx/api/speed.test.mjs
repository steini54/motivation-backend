import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { ApiError, createGeminiProvider } from "./provider.mjs";
import { createTranslationServer } from "./server.mjs";

function geminiReply(result) {
  return new Response(JSON.stringify({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(result) }] } }],
  }), { status: 200 });
}

test("speech is transcribed and translated in one minimal-thinking call", async () => {
  const bodies = [];
  const provider = createGeminiProvider({
    apiKey: "test",
    request: async (_url, options) => {
      bodies.push(JSON.parse(options.body));
      return geminiReply({ transcript: "Ciao", translation: "Hallo", sprechschrift: "HAL-lo" });
    },
  });

  const result = await provider.translateSpeech(Buffer.from("audio"), "m4a", "it", "de", new AbortController().signal);

  assert.deepEqual(result, { transcript: "Ciao", translation: "Hallo", sprechschrift: "HAL-lo" });
  assert.equal(bodies.length, 1);
  assert.deepEqual(bodies[0].generationConfig.thinkingConfig, { thinkingLevel: "minimal" });
  assert.deepEqual(Object.keys(bodies[0].generationConfig.responseJsonSchema.properties),
    ["transcript", "translation", "sprechschrift"]);
});

test("empty transcript reports no speech", async () => {
  const provider = createGeminiProvider({
    apiKey: "test",
    request: async () => geminiReply({ transcript: " ", translation: "", sprechschrift: "" }),
  });

  await assert.rejects(
    provider.translateSpeech(Buffer.from("audio"), "m4a", "de", "it", new AbortController().signal),
    (error) => error instanceof ApiError && error.code === "no_speech",
  );
});

test("unknown thinking level falls back to minimal", async () => {
  let body;
  const provider = createGeminiProvider({
    apiKey: "test",
    thinking: "extreme",
    request: async (_url, options) => {
      body = JSON.parse(options.body);
      return geminiReply({ translation: "Hallo", sprechschrift: "HAL-lo" });
    },
  });

  await provider.translate("Ciao", "it", "de", new AbortController().signal);

  assert.equal(body.generationConfig.thinkingConfig.thinkingLevel, "minimal");
});

async function post(server, payload) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/v1/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { status: response.status, body: await response.json() };
  } finally {
    server.close();
  }
}

const voice = { mode: "voice", sourceLanguage: "it", targetLanguage: "de", format: "m4a",
  audioBase64: Buffer.from("audio").toString("base64") };

test("quota check runs alongside the model call and the result is committed", async () => {
  const events = [];
  const provider = {
    configured: true,
    async translateSpeech() {
      events.push("model");
      return { transcript: "Ciao", translation: "Hallo", sprechschrift: "HAL-lo" };
    },
  };
  const access = {
    async reserve() {
      events.push("reserve");
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { id: "attempt" };
    },
    async commit(id) { events.push(`commit:${id}`); },
    async release(id) { events.push(`release:${id}`); },
  };

  const { status, body } = await post(createTranslationServer(provider, undefined, { access }), voice);

  assert.equal(status, 200);
  assert.equal(body.sourceText, "Ciao");
  assert.equal(body.translation, "Hallo");
  assert.deepEqual(events, ["reserve", "model", "commit:attempt"]);
});

test("refused quota wins and cancels the model call", async () => {
  let aborted = false;
  const provider = {
    configured: true,
    translateSpeech(_audio, _format, _source, _target, signal) {
      return new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => {
          aborted = true;
          reject(new ApiError(502, "provider_unavailable", "cancelled"));
        });
      });
    },
  };
  const access = {
    async reserve() { throw new ApiError(402, "trial_exhausted", "Used up."); },
    async commit() { assert.fail("nothing to commit"); },
    async release() { assert.fail("nothing to release"); },
  };

  const { status, body } = await post(createTranslationServer(provider, undefined, { access }), voice);

  assert.equal(status, 402);
  assert.equal(body.error.code, "trial_exhausted");
  assert.equal(aborted, true);
});

test("a failed model call releases the reserved sentence", async () => {
  const released = [];
  const provider = {
    configured: true,
    async translateSpeech() { throw new ApiError(422, "no_speech", "No speech."); },
  };
  const access = {
    async reserve() { return { id: "attempt" }; },
    async commit() { assert.fail("must not commit"); },
    async release(id) { released.push(id); },
  };

  const { status } = await post(createTranslationServer(provider, undefined, { access }), voice);

  assert.equal(status, 422);
  assert.deepEqual(released, ["attempt"]);
});
