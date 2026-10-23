const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const DEFAULT_PROMOTION_ENDS_AT = "2027-01-01T00:00:00+01:00";

function parseTimestamp(value, name) {
  const input = String(value || "").trim();
  if (!input) return null;
  const timestamp = Date.parse(input);
  const [year, month, day] = input.slice(0, 10).split("-").map(Number);
  const validDay = month >= 1 && month <= 12 && day >= 1 &&
    day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (!TIMESTAMP_PATTERN.test(input) || !Number.isFinite(timestamp) || !validDay) {
    throw new Error(`${name} must be an ISO 8601 date with a timezone.`);
  }
  return new Date(timestamp).toISOString();
}

function getPromotionConfig(env = process.env) {
  const enabledValue = String(env.VITAGEN_PROMO_ENABLED || "false").trim().toLowerCase();
  if (!["true", "false", "1", "0", "yes", "no", "on", "off"].includes(enabledValue)) {
    throw new Error("VITAGEN_PROMO_ENABLED must be true or false.");
  }
  const startsAt = parseTimestamp(env.VITAGEN_PROMO_STARTS_AT, "VITAGEN_PROMO_STARTS_AT");
  const endsAt = parseTimestamp(
    env.VITAGEN_PROMO_ENDS_AT ?? DEFAULT_PROMOTION_ENDS_AT,
    "VITAGEN_PROMO_ENDS_AT"
  );
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    throw new Error("VITAGEN_PROMO_ENDS_AT must be later than VITAGEN_PROMO_STARTS_AT.");
  }
  return Object.freeze({
    enabled: ["true", "1", "yes", "on"].includes(enabledValue),
    startsAt,
    endsAt,
  });
}

function getPromotionStatus(config, now = Date.now()) {
  const timestamp = Number(now);
  const started = !config.startsAt || timestamp >= Date.parse(config.startsAt);
  const ended = Boolean(config.endsAt && timestamp >= Date.parse(config.endsAt));
  const active = config.enabled && started && !ended;
  return {
    enabled: config.enabled,
    active,
    status: !config.enabled ? "disabled" : ended ? "ended" : started ? "active" : "scheduled",
    startsAt: config.startsAt,
    endsAt: config.endsAt,
    serverTime: new Date(timestamp).toISOString(),
  };
}

module.exports = { DEFAULT_PROMOTION_ENDS_AT, getPromotionConfig, getPromotionStatus };
