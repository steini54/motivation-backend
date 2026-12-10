import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const guestKey = "velyx-guest-key";
const tutorialKey = "velyx-tutorial-seen";
let guest: Promise<string> | undefined;

function read(key: string) {
  return Platform.OS === "web" ? Promise.resolve(window.localStorage.getItem(key)) : SecureStore.getItemAsync(key);
}

function write(key: string, value: string) {
  if (Platform.OS === "web") {
    window.localStorage.setItem(key, value);
    return Promise.resolve();
  }
  return SecureStore.setItemAsync(key, value);
}

async function loadGuestKey() {
  const existing = await read(guestKey);
  if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing;
  const bytes = await Crypto.getRandomBytesAsync(32);
  const value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  await write(guestKey, value);
  return value;
}

export function getGuestKey() {
  guest ??= loadGuestKey().catch((error) => {
    guest = undefined;
    throw error;
  });
  return guest;
}

export async function tutorialSeen() {
  return (await read(tutorialKey)) === "yes";
}

export function rememberTutorial() {
  return write(tutorialKey, "yes");
}

const aiConsentKey = "velyx-ai-consent";

/** AI processing consent is asked once per device and kept until the user revokes it. */
export async function readAiConsent() {
  return (await read(aiConsentKey)) === "granted";
}

export function saveAiConsent(granted: boolean) {
  if (granted) return write(aiConsentKey, "granted");
  if (Platform.OS === "web") {
    window.localStorage.removeItem(aiConsentKey);
    return Promise.resolve();
  }
  return SecureStore.deleteItemAsync(aiConsentKey);
}
