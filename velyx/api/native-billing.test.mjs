import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccess } from "./access.mjs";
import { createNativeBilling } from "./native-billing.mjs";

const account = "b91b588d-b734-4e73-a85d-edd47186f1dc";
const config = { apiKey: "test-server-key", projectId: "test-project", entitlement: "velyx_pro" };
const subscription = (environment, overrides = {}) => ({
  environment, store: "app_store", gives_access: true,
  entitlements: { items: [{ lookup_key: "velyx_pro" }] }, ...overrides,
});

test("enforces the store, entitlement and production environment", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.searchParams.get("environment"), "production");
    return Response.json({ items: [subscription("sandbox"),
      subscription("production", { store: "test_store" }),
      subscription("production", { gives_access: false }),
      subscription("production", { entitlements: { items: [{ lookup_key: "another_app" }] } })] });
  });
  assert.equal(await createNativeBilling(config).subscribed(account), false);
});

test("checks sandbox only for an explicitly approved QA account", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async (url) => {
    const environment = url.searchParams.get("environment");
    return Response.json({ items: environment === "sandbox" ? [subscription("sandbox", { store: "play_store" })] : [] });
  });
  const billing = createNativeBilling({ ...config, sandboxAccounts: account });
  assert.equal(await billing.subscribed(account), true);
  assert.equal(await billing.subscribed("different-user"), false);
  assert.equal(mock.mock.callCount(), 3);
});

test("a customer without a RevenueCat record retains access to the free trial", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ type: "resource_missing" }, { status: 404 }));
  assert.equal(await createNativeBilling(config).subscribed(account), false);
});

test("retries a provider failure and shares an in-flight verification", async (t) => {
  let succeed = false;
  const mock = t.mock.method(globalThis, "fetch", async () => succeed
    ? Response.json({ items: [subscription("production")] }) : new Response(null, { status: 503 }));
  const billing = createNativeBilling(config);
  await assert.rejects(billing.subscribed(account), { code: "billing_unavailable" });
  succeed = true;
  assert.deepEqual(await Promise.all([billing.subscribed(account), billing.subscribed(account)]), [true, true]);
  assert.equal(mock.mock.callCount(), 2);
});

test("keeps the backend token on its expected API when a page cursor is invalid", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ items: [], next_page: "https://wrong.example/?starting_after=fake" }));
  await assert.rejects(createNativeBilling(config).subscribed(account), { code: "billing_unavailable" });
  assert.equal(mock.mock.callCount(), 1);
});

test("grants unlimited access using the verified Supabase account and retains the guest quota", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, request) => {
    if (url.pathname === "/auth/v1/user") {
      assert.equal(request.headers.Authorization, "Bearer test-session");
      return Response.json({ id: account, email_confirmed_at: "2026-12-05" });
    }
    const payload = JSON.parse(request.body);
    if (payload.path === "/rest/v1/velyx_billing") return Response.json([]);
    if (payload.body.operation === "status") return Response.json({ remaining: { it: 0, fr: 2, en: 2 } });
    return Response.json({ id: "guest-attempt" });
  });
  const access = createAccess({ supabaseUrl: "https://example.test", nativeBilling: {
    async subscribed(id) { assert.equal(id, account); return true; },
  } });
  const signedIn = { headers: { authorization: "Bearer test-session" } };
  assert.equal((await access.status(signedIn)).nativeSubscribed, true);
  assert.deepEqual(await access.reserve(signedIn, "it"), {});
  assert.deepEqual(await access.reserve({ headers: { "x-velyx-guest": "a".repeat(64) } }, "it"), { id: "guest-attempt" });
});
