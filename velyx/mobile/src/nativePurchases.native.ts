import { isRunningInExpoGo } from "expo";
import { Linking, Platform } from "react-native";
import Purchases, { PURCHASES_ERROR_CODE } from "react-native-purchases";
import type { NativeAction, NativePlan, NativeResult } from "./nativePurchases";

const apiKey = (Platform.OS === "ios" ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY :
  process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY)?.trim();
const entitlement = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT?.trim() || "velyx_pro";
const offeringId = process.env.EXPO_PUBLIC_REVENUECAT_OFFERING?.trim() || "velyx";
export const nativePurchasesAvailable = !isRunningInExpoGo() &&
  Boolean(Platform.OS === "ios" ? apiKey?.startsWith("appl_") :
    Platform.OS === "android" && apiKey?.startsWith("goog_"));

let currentOperation: Promise<unknown> = Promise.resolve();

const STORE_READ_TIMEOUT = 12_000;

function withTimeout<T>(work: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("The store did not respond.")), milliseconds);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

/** Runs store calls one after another. Reads get a time limit, so a silent store cannot block later calls. */
function withAccount<T>(accountId: string, action: () => Promise<T>, timeout?: number): Promise<T> {
  const run = async () => {
    if (!nativePurchasesAvailable || !apiKey) throw new Error("Native billing is unavailable.");
    if (!await Purchases.isConfigured()) Purchases.configure({ apiKey, appUserID: accountId });
    else if (await Purchases.getAppUserID() !== accountId) await Purchases.logIn(accountId);
    return action();
  };
  const operation = currentOperation.then(() => timeout ? withTimeout(run(), timeout) : run());
  currentOperation = operation.catch(() => undefined);
  return operation;
}

export function loadNativePlan(accountId: string): Promise<NativePlan | null> {
  return withAccount(accountId, async () => {
    const offerings = await Purchases.getOfferings();
    const storePackage = offerings.all[offeringId]?.monthly;
    if (!storePackage) return null;
    if (Platform.OS === "android") {
      const androidOption = storePackage.product.subscriptionOptions?.find((option) =>
        option.isBasePlan && option.id === "monthly" && !option.isPrepaid && option.billingPeriod?.iso8601 === "P1M"
      );
      const price = androidOption?.fullPricePhase?.price.formatted;
      return androidOption && price ? { price, storePackage, androidOption } : null;
    }
    if (storePackage.product.subscriptionPeriod !== "P1M") return null;
    return { price: storePackage.product.priceString, storePackage };
  }, STORE_READ_TIMEOUT);
}

export function getNativeSubscription(accountId: string): Promise<boolean> {
  return withAccount(accountId, async () => {
    await Purchases.invalidateCustomerInfoCache();
    const info = await Purchases.getCustomerInfo();
    return Boolean(info.entitlements.active[entitlement]);
  }, STORE_READ_TIMEOUT);
}

export function runNativeAction(accountId: string, action: NativeAction, plan: NativePlan | null): Promise<NativeResult> {
  return withAccount(accountId, async () => {
    if (action === "portal") {
      const info = await Purchases.getCustomerInfo();
      const link = info.managementURL && new URL(info.managementURL);
      if (!link || link.protocol !== "https:" || !["apps.apple.com", "play.google.com"].includes(link.hostname)) {
        throw new Error("No store subscription management link.");
      }
      await Linking.openURL(link.href);
      return "opened";
    }
    if (action === "restore") {
      const info = await Purchases.restorePurchases();
      return info.entitlements.active[entitlement] ? "active" : "nothing_to_restore";
    }
    if (!plan) throw new Error("No subscription is available.");
    try {
      const { customerInfo } = plan.androidOption
        ? await Purchases.purchaseSubscriptionOption(plan.androidOption)
        : await Purchases.purchasePackage(plan.storePackage);
      return customerInfo.entitlements.active[entitlement] ? "active" : "pending";
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return "cancelled";
      if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return "pending";
      throw error;
    }
  });
}
