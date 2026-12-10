import { CryptoDigestAlgorithm, digest, getRandomValues } from "expo-crypto";

export function configureAuthCrypto() {
  const existing = globalThis.crypto;
  if (typeof existing?.getRandomValues === "function" && existing.subtle) return;

  // Supabase Auth uses Web Crypto for S256 PKCE on the email flows.
  const nativeCrypto = Object.create(existing ?? null);
  Object.defineProperties(nativeCrypto, {
    getRandomValues: { value: getRandomValues },
    subtle: {
      value: existing?.subtle ?? {
        digest(algorithm: string, data: Parameters<typeof digest>[1]) {
          if (algorithm !== "SHA-256") throw new Error("Unsupported digest algorithm");
          return digest(CryptoDigestAlgorithm.SHA256, data);
        },
      },
    },
  });
  Object.defineProperty(globalThis, "crypto", { configurable: true, value: nativeCrypto });
}
