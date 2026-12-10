import "react-native-url-polyfill/auto";
import { createClient, type SupportedStorage } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { configureAuthCrypto } from "./authCrypto";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://aofvxvzgwckbmmtkuruy.supabase.co";
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_xRgOCy08xmiFcnv2CbGVMA_kTaa-rnj";
const storageKey = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;

const storage: SupportedStorage = Platform.OS === "web" ? {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
} : {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

configureAuthCrypto();

export const supabase = createClient(url, publishableKey, {
  auth: {
    storage,
    storageKey,
    flowType: "pkce",
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: true,
  },
});

// A recovery session can survive a process restart. Keep the reset form active until completion.
const recoveryKey = `velyx-recovery-${new URL(url).hostname}`;

export async function needsPasswordReset() {
  return await storage.getItem(recoveryKey) === "pending";
}

export async function setPasswordResetPending(pending: boolean) {
  if (pending) await storage.setItem(recoveryKey, "pending");
  else await storage.removeItem(recoveryKey);
}

export async function deleteAccount(accessToken: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${url}/functions/v1/delete-account`, {
      method: "POST",
      headers: { apikey: publishableKey, Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    });
    return response.status === 204;
  } finally {
    clearTimeout(timer);
  }
}

export async function forgetDeletedAccount() {
  try {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (!error) return;
  } catch {
    // Account deletion already invalidated the remote identity.
  }
  await storage.removeItem(storageKey);
}

type CallbackKind = "confirm" | "reset";

export function emailRedirect(kind: CallbackKind) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
    throw new Error("S256 PKCE requires Web Crypto");
  }
  return Platform.OS === "web"
    ? `${window.location.origin}/?auth=${kind}`
    : `velyx://auth/${kind}`;
}

export function readAuthCallback(value: string) {
  let target: URL;
  try {
    target = new URL(value);
  } catch {
    return null;
  }
  const kind = Platform.OS === "web"
    ? target.origin === window.location.origin && target.pathname === "/" && target.searchParams.get("auth")
    : target.protocol === "velyx:" && target.hostname === "auth" && target.pathname.slice(1);
  if (kind !== "confirm" && kind !== "reset") return null;

  const error = target.searchParams.get("error") || new URLSearchParams(target.hash.slice(1)).get("error");
  return { kind, code: error ? null : target.searchParams.get("code"), flowId: target.searchParams.get("sb_flow_id") };
}
