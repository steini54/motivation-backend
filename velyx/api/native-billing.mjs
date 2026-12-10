import { ApiError } from "./provider.mjs";

const apiOrigin = "https://api.revenuecat.com";
const nativeStores = new Set(["app_store", "play_store"]);
const cacheLifetime = 15_000;
const maxCustomers = 1000;
const unavailable = () => new ApiError(503, "billing_unavailable", "Subscription access could not be verified.");

export function createNativeBilling({ apiKey, projectId, entitlement, sandboxAccounts = "" }) {
  if (!apiKey || !projectId || !entitlement) return null;
  const approvedSandbox = new Set(sandboxAccounts.split(",").map((id) => id.trim()).filter(Boolean));
  const cache = new Map();

  async function hasSubscription(accountId, environment) {
    const path = `/v2/projects/${encodeURIComponent(projectId)}/customers/${encodeURIComponent(accountId)}/subscriptions`;
    const url = new URL(path, apiOrigin);
    url.searchParams.set("environment", environment);
    const seen = new Set();
    do {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (response.status === 404 && (await response.json().catch(() => null))?.type === "resource_missing") return false;
      if (!response.ok) throw unavailable();
      const page = await response.json();
      if (!Array.isArray(page.items)) throw unavailable();
      if (page.items.some((subscription) => subscription?.gives_access === true &&
        subscription.environment === environment && nativeStores.has(subscription.store) &&
        subscription.entitlements?.items?.some((item) => item.lookup_key === entitlement))) return true;
      if (!page.next_page) return false;
      const next = new URL(page.next_page, apiOrigin);
      const cursor = next.searchParams.get("starting_after");
      if (next.origin !== apiOrigin || next.pathname !== path || !cursor || seen.has(cursor) || seen.size >= 19) {
        throw unavailable();
      }
      seen.add(cursor);
      url.searchParams.set("starting_after", cursor);
    } while (true);
  }

  return {
    subscribed(accountId) {
      const now = Date.now();
      const existing = cache.get(accountId);
      if (existing && (existing.expires === null || existing.expires > now)) return existing.result;
      cache.delete(accountId);
      if (cache.size >= maxCustomers) cache.delete(cache.keys().next().value);
      const entry = { expires: null, result: null };
      entry.result = (async () => {
        try {
          return await hasSubscription(accountId, "production") ||
            (approvedSandbox.has(accountId) && await hasSubscription(accountId, "sandbox"));
        } catch {
          if (cache.get(accountId) === entry) cache.delete(accountId);
          throw unavailable();
        } finally {
          entry.expires = Date.now() + cacheLifetime;
        }
      })();
      cache.set(accountId, entry);
      return entry.result;
    },
  };
}
