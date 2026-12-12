import { createGeminiProvider } from "./provider.mjs";
import { createTranslationServer } from "./server.mjs";
import { createAccess } from "./access.mjs";
import { createNativeBilling } from "./native-billing.mjs";

const platformPort = process.env.PORT;
const host = process.env.VELYX_HOST || (platformPort ? "0.0.0.0" : "127.0.0.1");
const port = Number(platformPort || process.env.VELYX_PORT || 4325);
const provider = createGeminiProvider({
  apiKey: process.env.GEMINI_API_KEY?.trim(),
  model: process.env.VELYX_GEMINI_MODEL?.trim() || undefined,
  thinking: process.env.VELYX_GEMINI_THINKING?.trim() || undefined,
});

const railway = Boolean(process.env.RAILWAY_ENVIRONMENT_ID);
const configuredLimit = Number(process.env.VELYX_GEMINI_DAILY_CALLS);
const dailyCalls = railway
  ? (Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 300)
  : undefined;

const accessEnabled = process.env.VELYX_ACCESS_ENABLED === "true";
const {
  VELYX_SUPABASE_URL, VELYX_SUPABASE_PUBLISHABLE_KEY, VELYX_DB_GATEWAY_TOKEN,
  VELYX_STRIPE_SECRET_KEY, VELYX_STRIPE_PRICE_ID, VELYX_STRIPE_WEBHOOK_SECRET, VELYX_STRIPE_PORTAL_CONFIG, VELYX_WEB_ORIGIN,
} = process.env;
if (accessEnabled && (!VELYX_SUPABASE_URL || !VELYX_SUPABASE_PUBLISHABLE_KEY || !VELYX_DB_GATEWAY_TOKEN)) {
  throw new Error("VELYX access requires its Supabase URL, publishable key and scoped gateway token");
}
const access = accessEnabled ? createAccess({
  supabaseUrl: VELYX_SUPABASE_URL, publicKey: VELYX_SUPABASE_PUBLISHABLE_KEY, gatewayToken: VELYX_DB_GATEWAY_TOKEN,
  stripeKey: VELYX_STRIPE_SECRET_KEY, priceId: VELYX_STRIPE_PRICE_ID,
  webhookSecret: VELYX_STRIPE_WEBHOOK_SECRET, portalConfig: VELYX_STRIPE_PORTAL_CONFIG, webOrigin: VELYX_WEB_ORIGIN,
  nativeBilling: createNativeBilling({
    apiKey: process.env.VELYX_REVENUECAT_SECRET_KEY?.trim(),
    projectId: process.env.VELYX_REVENUECAT_PROJECT_ID?.trim(),
    entitlement: process.env.VELYX_REVENUECAT_ENTITLEMENT?.trim() || "velyx_pro",
    sandboxAccounts: process.env.VELYX_REVENUECAT_SANDBOX_ACCOUNTS,
  }),
}) : undefined;

createTranslationServer(provider, VELYX_WEB_ORIGIN, { dailyCalls, access }).listen(port, host, () => {
  console.log(`VELYX API listening at http://${host}:${port}`);
  if (!provider.configured) console.log("VELYX provider credentials are missing.");
});
