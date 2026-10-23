const test = require("node:test");
const assert = require("node:assert/strict");
const { getPaymentConfig } = require("../config/payment");
const { createPaymentService } = require("../services/stripe-service");

const input = {
  sessionId: "cs_test_pricing",
  documentType: "motivation",
  styleName: "swiss-line.css",
  documentHash: "a".repeat(64),
  accessId: "d58d7955-61ae-4a1d-94db-d0934ce7caf2",
  checkoutAttemptId: "pricing-regression",
};

function fixture(env = {}) {
  const calls = [];
  let session;
  let price = { active: true, type: "one_time", unit_amount: 199, currency: "chf" };
  const config = getPaymentConfig(env);
  const service = createPaymentService({
    config,
    stripeClient: {
      prices: { async retrieve() { return price; } },
      checkout: { sessions: {
        async create(params, options) {
          calls.push({ params, options });
          return { id: "cs_test_pricing", url: "https://checkout.stripe.com/test" };
        },
        async retrieve() { return session; },
      } },
    },
  });
  return {
    service, config, calls,
    setPrice(value) { price = value; },
    setSession(value) { session = value; },
    paidSession(amount, originalPrice = amount) {
      return {
        id: input.sessionId, payment_status: "paid", currency: "chf", amount_total: amount,
        metadata: {
          product: "vitagen_pdf", document_type: input.documentType,
          style_name: input.styleName, document_hash: input.documentHash,
          access_id: input.accessId,
          ...(originalPrice === null ? {} : { price_cents: String(originalPrice) }),
        },
      };
    },
  };
}

test("premium checkout charges 199 cents server-side and supports later price changes", async () => {
  const f = fixture();
  assert.equal(f.config.priceCents, 199);
  for (const documentType of ["lebenslauf", "motivation"]) {
    await f.service.createCheckoutSession({ ...input, documentType, priceCents: 1 });
    const { params, options } = f.calls.at(-1);
    assert.equal(params.line_items[0].price_data.unit_amount, 199);
    assert.equal(params.line_items[0].price_data.currency, "chf");
    assert.equal(params.metadata.price_cents, "199");
    assert.match(options.idempotencyKey, /chf-199-inline/);
    assert.deepEqual(params.payment_method_types, ["card", "twint"]);
  }
  const changed = fixture({ VITAGEN_PRICE_CENTS: "299" });
  await changed.service.createCheckoutSession(input);
  assert.equal(changed.calls[0].params.line_items[0].price_data.unit_amount, 299);
});

test("existing completed payments survive a price reduction without weakening document checks", async () => {
  const f = fixture();
  for (const session of [f.paidSession(199), f.paidSession(299), f.paidSession(990, null), f.paidSession(999, null)]) {
    f.setSession(session);
    assert.equal((await f.service.verifyPaidSession(input)).paymentStatus, "paid");
    assert.equal((await f.service.verifyPremiumAccess(input)).paymentStatus, "paid");
  }
  for (const session of [f.paidSession(1, 199), f.paidSession(100, null)]) {
    f.setSession(session);
    await assert.rejects(f.service.verifyPaidSession(input), { code: "PAYMENT_AMOUNT_MISMATCH" });
    await assert.rejects(f.service.verifyPremiumAccess(input), { code: "PAYMENT_AMOUNT_MISMATCH" });
  }
  f.setSession({ ...f.paidSession(199), payment_status: "unpaid" });
  await assert.rejects(f.service.verifyPaidSession(input), { code: "PAYMENT_NOT_PAID" });
  f.setSession(f.paidSession(990, null));
  await assert.rejects(f.service.verifyPaidSession({ ...input, documentHash: "b".repeat(64) }), { code: "PAYMENT_DOCUMENT_MISMATCH" });
  await assert.rejects(f.service.verifyPremiumAccess({ ...input, accessId: "other-document-access" }), { code: "PAYMENT_ACCESS_MISMATCH" });
});

test("a stale Stripe Price ID cannot charge the previous price", async () => {
  const f = fixture({ STRIPE_PRICE_ID: "price_existing" });
  f.setPrice({ active: true, type: "one_time", unit_amount: 990, currency: "chf" });
  await assert.rejects(f.service.createCheckoutSession(input), { code: "PAYMENT_PRICE_MISMATCH" });
  assert.equal(f.calls.length, 0);
  f.setPrice({ active: true, type: "one_time", unit_amount: 199, currency: "chf" });
  await f.service.createCheckoutSession(input);
  assert.deepEqual(f.calls[0].params.line_items, [{ price: "price_existing", quantity: 1 }]);
});
