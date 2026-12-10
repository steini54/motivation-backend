import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { accessLabels, billingMessage } from "./AccessPanel";
import { getAccessSummary, getBillingLink, TranslationError, type AccessSummary } from "./api";
import type { Locale } from "./i18n";
import { getNativeSubscription, loadNativePlan, nativePurchasesAvailable, runNativeAction, type NativeAction, type NativePlan } from "./nativePurchases";

export const privacyPolicyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim() ||
  "https://velyx-api-production.up.railway.app/privacy.html";

export type PanelScreen = "guide" | "billing" | null;

/** Subscription state shared by the paywall panel and the Account tab. */
export function useBilling({ locale, accessToken, accountId }: { locale: Locale; accessToken?: string; accountId?: string }) {
  const [panel, setPanel] = useState<PanelScreen>(null);
  const [summary, setSummary] = useState<AccessSummary | null>(null);
  const [nativePlan, setNativePlan] = useState<NativePlan | null>(null);
  const [nativeSubscribed, setNativeSubscribed] = useState<boolean | null>(null);
  const [purchasePending, setPurchasePending] = useState(false);
  const [showActivation, setShowActivation] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [watching, setWatching] = useState(false);
  const request = useRef(false);
  const accessCopy = accessLabels(locale);
  const nativeReady = nativePurchasesAvailable && Boolean(accountId && (summary?.nativeBillingEnabled || nativeSubscribed));

  function confirmActivation() {
    setNativeSubscribed(true);
    setPurchasePending(false);
    setNativePlan(null);
    setShowActivation(true);
  }

  async function refresh() {
    if (request.current) return;
    request.current = true;
    setBusy(true);
    setProblem("");
    try {
      const storeAccount = nativePurchasesAvailable ? accountId : undefined;
      const [server, store] = await Promise.allSettled([
        getAccessSummary(accessToken),
        storeAccount ? getNativeSubscription(storeAccount) : Promise.resolve(null),
      ]);
      if (server.status === "fulfilled") setSummary(server.value);
      const storeActive = store.status === "fulfilled" ? store.value : null;
      if (storeActive !== null) setNativeSubscribed(storeActive);
      const confirmed = storeActive || (server.status === "fulfilled" && server.value.nativeSubscribed);
      if (confirmed && purchasePending) confirmActivation();
      if (server.status === "rejected") {
        if (!storeActive) throw server.reason;
        return;
      }
      if (server.value.subscribed || storeActive) {
        setNativePlan(null);
        return;
      }
      if (storeAccount && server.value.nativeBillingEnabled) {
        if (store.status === "rejected") {
          if (nativeSubscribed !== true) setNativeSubscribed(null);
          setProblem(accessCopy.billingUnavailable);
        } else if (!purchasePending) {
          setNativePlan(await loadNativePlan(storeAccount).catch(() => {
            setProblem(accessCopy.storeLoadError);
            return null;
          }));
        }
      }
    } catch (cause) {
      setProblem(cause instanceof TranslationError && cause.code === "sign_in_required" ? "" :
        billingMessage(locale, cause instanceof TranslationError ? cause.code : "billing_unavailable"));
    } finally {
      request.current = false;
      setBusy(false);
    }
  }

  // Refresh whenever the paywall or the Account tab shows subscription state.
  const visible = panel === "billing" || watching;

  useEffect(() => {
    if (visible) void refresh();
  }, [visible]);

  useEffect(() => {
    if (!visible || !accountId || !nativePurchasesAvailable) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => listener.remove();
  }, [visible, accountId, accessToken, locale, purchasePending, nativeSubscribed]);

  useEffect(() => {
    if (!visible || !purchasePending) return;
    let attempts = 0;
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
      if (++attempts === 4) clearInterval(interval);
    }, 15_000);
    return () => clearInterval(interval);
  }, [visible, purchasePending, accountId, accessToken, locale, nativeSubscribed]);

  async function act(kind: NativeAction) {
    if (!accessToken || request.current) return;
    request.current = true;
    setBusy(true);
    setProblem("");
    try {
      if (Platform.OS === "web") {
        if (kind !== "restore") window.location.assign(await getBillingLink(kind, accessToken));
        return;
      }
      if (!accountId || !nativeReady) return;
      if (kind === "checkout") {
        if (purchasePending || nativeSubscribed !== false) return;
        const storeActive = await getNativeSubscription(accountId);
        setNativeSubscribed(storeActive);
        if (storeActive) return;
        const current = await getAccessSummary(accessToken);
        setSummary(current);
        if (!current.nativeBillingEnabled || !nativePlan || !privacyPolicyUrl.startsWith("https://")) return;
        if (current.subscribed) return;
      }
      const result = await runNativeAction(accountId, kind, nativePlan);
      if (result === "cancelled" || result === "opened") return;
      if (result === "active" && kind === "checkout") confirmActivation();
      else if (result === "active") {
        setNativeSubscribed(true);
        setNativePlan(null);
        if (purchasePending) confirmActivation();
      } else if (result === "pending") setPurchasePending(true);
      const updated = await getAccessSummary(accessToken).catch((cause) => {
        if (result === "nothing_to_restore") throw cause;
        return null;
      });
      if (!updated) return;
      setSummary(updated);
      if (result === "pending" && updated.nativeSubscribed) confirmActivation();
      if (result === "nothing_to_restore" && !updated.subscribed && !nativeSubscribed) setProblem(accessCopy.nothingToRestore);
    } catch (cause) {
      setProblem(billingMessage(locale, cause instanceof TranslationError ? cause.code : ""));
    } finally {
      request.current = false;
      setBusy(false);
    }
  }

  function openPanel(screen: Exclude<PanelScreen, null>, quotaExhausted = false) {
    setExhausted(quotaExhausted);
    setPanel(screen);
  }

  function closePanel() {
    setPanel(null);
    setShowActivation(false);
    setProblem("");
  }

  const subscribed = Boolean(summary?.subscribed || nativeSubscribed);
  return {
    panel, summary, nativePlan, nativeSubscribed, nativeReady, purchasePending, showActivation, problem, busy, exhausted, subscribed,
    refresh, act, openPanel, closePanel, setWatching, dismissActivation: () => setShowActivation(false),
  };
}

export type Billing = ReturnType<typeof useBilling>;
