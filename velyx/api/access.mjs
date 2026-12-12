import { createHash } from "node:crypto";
import Stripe from "stripe";
import { ApiError } from "./provider.mjs";

const tokenPattern = /^[a-f0-9]{64}$/;
const authFailure = () => new ApiError(401, "sign_in_required", "Sign in to continue.");
const unavailable = () => new ApiError(503, "access_unavailable", "Access could not be checked. Try again.");
const billingUnavailable = () => new ApiError(503, "billing_unavailable", "Billing is not available right now.");

export function createAccess({ supabaseUrl, publicKey, gatewayToken, stripeKey, priceId, webhookSecret, portalConfig, webOrigin, nativeBilling }) {
  const origin = webOrigin && new URL(webOrigin);
  const live = /^([rs]k)_live_/.test(stripeKey || "");
  const webUrl = origin?.protocol === "https:" || (!live && origin?.hostname === "localhost") ? origin.origin : null;
  const stripe = stripeKey && priceId && webhookSecret && portalConfig && webUrl
    ? new Stripe(stripeKey, { timeout: 10000, maxNetworkRetries: 1 }) : null;
  let cachedPrice;

  async function database(path, { method = "GET", body, query, prefer, bearer } = {}) {
    const url = new URL(bearer ? path : "/functions/v1/access-db", supabaseUrl);
    const options = bearer ? { headers: { apikey: publicKey, Authorization: `Bearer ${bearer}` } } : {
      method: "POST",
      headers: { "x-velyx-db-token": gatewayToken, "Content-Type": "application/json" },
      body: JSON.stringify({ path, method, query, prefer, body }),
    };
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(14000) });
    if (bearer && (response.status === 401 || response.status === 403)) throw authFailure();
    if (!response.ok) throw unavailable();
    return response.status === 204 || response.headers.get("content-length") === "0" ? null : response.json();
  }

  function allowedWeb(request) {
    return Boolean(webUrl && (request.headers.origin === webUrl ||
      (!request.headers.origin && request.headers["sec-fetch-site"] === "same-origin" &&
        request.headers.host === origin.host)));
  }

  async function identify(request) {
    const header = request.headers["x-velyx-guest"];
    const guestHash = typeof header === "string" && tokenPattern.test(header)
      ? createHash("sha256").update(header).digest("hex") : null;
    const authorization = request.headers.authorization;
    if (!authorization) {
      if (!guestHash) throw new ApiError(401, "guest_required", "Start a trial or sign in.");
      return { guestHash };
    }
    const bearer = /^Bearer (\S+)$/i.exec(authorization)?.[1];
    if (!bearer) throw authFailure();
    const user = await database("/auth/v1/user", { bearer });
    if (!user?.id || !user.email_confirmed_at || user.is_anonymous) throw authFailure();
    return { guestHash, accountId: user.id, email: user.email };
  }

  function trial(operation, identity, extra = {}) {
    return database("/rest/v1/rpc/velyx_trial_access", { method: "POST", body: {
      operation, guest_hash: identity.guestHash, input_account: identity.accountId, ...extra,
    } });
  }

  async function billingRow(query) {
    const rows = await database("/rest/v1/velyx_billing", { query: {
      select: "account_id,stripe_customer_id,active,checked_at", ...query, limit: "1",
    } });
    return rows[0];
  }

  async function getPrice() {
    if (!stripe) return null;
    if (cachedPrice?.expires > Date.now()) return cachedPrice.value;
    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || price.livemode !== live || price.type !== "recurring" ||
        price.billing_scheme !== "per_unit" || price.recurring?.usage_type !== "licensed" ||
        !Number.isInteger(price.unit_amount) || price.unit_amount <= 0) throw billingUnavailable();
    const value = { amount: price.unit_amount, currency: price.currency, interval: price.recurring.interval,
      count: price.recurring.interval_count };
    cachedPrice = { expires: Date.now() + 5 * 60_000, value };
    return value;
  }

  async function subscriptions(customerId) {
    const all = [];
    for await (const subscription of stripe.subscriptions.list({ customer: customerId, status: "all", price: priceId,
      expand: ["data.latest_invoice"], limit: 25 })) {
      all.push(subscription);
    }
    return all;
  }

  function paidSubscription(subscription) {
    return subscription.livemode === live && subscription.status === "active" &&
      subscription.latest_invoice?.status === "paid";
  }

  async function synchronize(row) {
    if (!stripe || !row) return row;
    const checkedAt = new Date().toISOString();
    const active = (await subscriptions(row.stripe_customer_id)).some(paidSubscription);
    const changed = await database("/rest/v1/velyx_billing", { method: "PATCH", prefer: "return=representation",
      query: { account_id: `eq.${row.account_id}`, or: `(checked_at.is.null,checked_at.lte.${checkedAt})` },
      body: { active, checked_at: checkedAt } });
    return changed[0] || await billingRow({ account_id: `eq.${row.account_id}` });
  }

  async function status(request) {
    const identity = await identify(request);
    const { accountId } = identity;
    const [usage, billing, nativeActive] = await Promise.all([
      trial("status", identity),
      accountId ? billingRow({ account_id: `eq.${accountId}` }).then(synchronize) : undefined,
      accountId ? nativeBilling?.subscribed(accountId) : false,
    ]);
    if (usage.claimed) throw authFailure();
    const nativeSubscribed = Boolean(nativeActive);
    // Only the configured web app advertises a web checkout.
    const price = allowedWeb(request) ? await getPrice().catch(() => null) : null;
    return { remaining: usage.remaining, subscribed: Boolean(stripe && billing?.active) || nativeSubscribed,
      hasBilling: Boolean(billing), price, nativeBillingEnabled: Boolean(nativeBilling), nativeSubscribed };
  }

  async function reserve(request, pair) {
    const identity = await identify(request);
    if (identity.accountId) {
      // Ask RevenueCat while the billing row loads; it is only awaited when web billing is not active.
      const native = nativeBilling?.subscribed(identity.accountId);
      native?.catch(() => undefined);
      const row = await billingRow({ account_id: `eq.${identity.accountId}` });
      const stale = row && (!row.checked_at || Date.now() - Date.parse(row.checked_at) > 60_000);
      const billing = stale ? await synchronize(row) : row;
      if ((stripe && billing?.active) || await native) return {};
    }
    const usage = await trial("reserve", identity, { input_pair: pair });
    if (usage.claimed) throw authFailure();
    if (!usage.id) throw new ApiError(402, "trial_exhausted", "You used both free sentences for this language.");
    return usage;
  }

  async function customer(identity) {
    const query = { account_id: `eq.${identity.accountId}` };
    const existing = await billingRow(query);
    if (existing) return existing.stripe_customer_id;
    const created = await stripe.customers.create({ metadata: { velyx_account_id: identity.accountId } },
      { idempotencyKey: `velyx-customer:${identity.accountId}` });
    await database("/rest/v1/velyx_billing", { method: "POST", query: { on_conflict: "account_id" },
      prefer: "resolution=ignore-duplicates,return=minimal",
      body: { account_id: identity.accountId, stripe_customer_id: created.id } });
    return (await billingRow(query)).stripe_customer_id;
  }

  async function billingLink(request, kind) {
    if (!stripe || !allowedWeb(request)) throw billingUnavailable();
    const identity = await identify(request);
    if (!identity.accountId) throw authFailure();
    await trial("status", identity);
    const row = await billingRow({ account_id: `eq.${identity.accountId}` });
    if (kind === "portal") {
      if (!row) throw new ApiError(404, "billing_unavailable", "No billing account.");
      const portal = await stripe.billingPortal.sessions.create({
        customer: row.stripe_customer_id, configuration: portalConfig, return_url: webUrl,
      });
      return { url: portal.url };
    }
    if (await nativeBilling?.subscribed(identity.accountId)) {
      throw new ApiError(409, "billing_exists", "Manage your existing subscription in its store.");
    }
    await getPrice();
    const customerId = row?.stripe_customer_id || await customer(identity);
    const existing = await subscriptions(customerId);
    if (existing.some((item) => !["canceled", "incomplete_expired"].includes(item.status))) {
      throw new ApiError(409, "billing_exists", "Manage your existing subscription.");
    }
    const { data: [last] } = await stripe.checkout.sessions.list({ customer: customerId, limit: 1 });
    if (last?.status === "open" && last.url) return { url: last.url };
    if (last?.status === "complete" && !existing.some((item) => item.id === last.subscription)) {
      throw new ApiError(409, "billing_pending", "Your checkout is being processed.");
    }
    const checkout = await stripe.checkout.sessions.create({
      customer: customerId, mode: "subscription", line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${webUrl}/?billing=return`, cancel_url: `${webUrl}/?billing=return`,
      client_reference_id: identity.accountId,
      integration_identifier: "velyx-web-nqzvkbwr",
    }, { idempotencyKey: `velyx-checkout:${customerId}:${last?.id ?? "first"}` });
    return { url: checkout.url };
  }

  async function webhook(raw, signature) {
    if (!stripe) throw billingUnavailable();
    let event;
    try {
      event = stripe.webhooks.constructEvent(raw, signature, webhookSecret);
    } catch {
      throw new ApiError(400, "invalid_signature", "Invalid Stripe signature.");
    }
    if (event.livemode === live && [
      "checkout.session.completed", "checkout.session.async_payment_succeeded",
      "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted",
      "invoice.paid", "invoice.payment_failed",
    ].includes(event.type)) {
      const customer = event.data.object.customer;
      if (typeof customer === "string") {
        const row = await billingRow({ stripe_customer_id: `eq.${customer}` });
        if (row) await synchronize(row);
      }
    }
    return { received: true };
  }

  return {
    billingConfigured: Boolean(stripe), nativeBillingConfigured: Boolean(nativeBilling), status, reserve, billingLink, webhook,
    async commit(id) {
      if (id && !(await trial("commit", {}, { attempt_id: id })).ok) throw unavailable();
    },
    async release(id) {
      if (id) await trial("release", {}, { attempt_id: id });
    },
  };
}
