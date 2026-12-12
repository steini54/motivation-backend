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
  const [refreshing, setRefreshing] = useState(false);
  const [statusFailed, setStatusFailed] = useState(false);
  const acting = useRef(false);
  const currentRefresh = useRef<Promise<void> | null>(null);
  const accessCopy = accessLabels(locale);
  const subscribed = Boolean(summary?.subscribed || nativeSubscribed);
  const nativeReady = nativePurchasesAvailable && Boolean(accountId && (summary?.nativeBillingEnabled || nativeSubscribed));

  function confirmActivation() {
    setNativeSubscribed(true);
    setPurchasePending(false);
    setNativePlan(null);
    setShowActivation(true);
  }

  /** Updates quietly: known status stays on screen and buttons stay usable. */
  function refresh(): Promise<void> {
    if (acting.current) return Promise.resolve();
    if (!currentRefresh.current) {
      setRefreshing(true);
      currentRefresh.current = loadStatus().finally(() => {
        currentRefresh.current = null;
        setRefreshing(false);
      });
    }
    return currentRefresh.current;
  }

  /** The user asked for an update, so show that it is running. */
  async function refreshNow() {
    if (acting.current) return;
    setBusy(true);
    await refresh();
    setBusy(false);
  }

  async function loadStatus() {
    setStatusFailed(false);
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
      setStatusFailed(true);
      setProblem(cause instanceof TranslationError && cause.code === "sign_in_required" ? "" :
        billingMessage(locale, cause instanceof TranslationError ? cause.code : "billing_unavailable"));
    }
  }

  // Load once at start so the status is ready before the Account tab opens, then again
  // whenever subscription state becomes visible or the session token is renewed.
  const visible = panel === "billing" || watching;

  useEffect(() => {
    void refresh();
  }, [visible, accessToken]);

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
    if (!accessToken || acting.current) return;
    acting.current = true;
    setBusy(true);
    try {
      // A quiet refresh may still be running; let it finish so it cannot overwrite the result.
      await currentRefresh.current;
      setProblem("");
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
        if (subscribed && !purchasePending) setNativeSubscribed(true);
        else confirmActivation();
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
      acting.current = false;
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

  return {
    panel, summary, nativePlan, nativeSubscribed, nativeReady, purchasePending, showActivation, problem, busy, exhausted, subscribed, statusFailed,
    // Only the first load has nothing to show yet; later refreshes stay in the background.
    loading: refreshing && (!summary || (nativeReady && !subscribed && !purchasePending && !nativePlan)),
    refreshNow, act, openPanel, closePanel, setWatching,
  };
}

export type Billing = ReturnType<typeof useBilling>;
