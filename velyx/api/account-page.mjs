import { readFileSync } from "node:fs";

const defaultSupabaseUrl = "https://aofvxvzgwckbmmtkuruy.supabase.co";
const defaultPublishableKey = "sb_publishable_xRgOCy08xmiFcnv2CbGVMA_kTaa-rnj";
const script = readFileSync(new URL("./account-page.js", import.meta.url));

export function createAccountPage({
  supabaseUrl = defaultSupabaseUrl, publishableKey = defaultPublishableKey,
} = {}) {
  const supabaseOrigin = new URL(supabaseUrl).origin;
  if (!/^https:\/\/[a-z0-9][a-z0-9.-]+(?::\d+)?$/i.test(supabaseOrigin) || !/^sb_publishable_[\w-]+$/.test(publishableKey)) {
    throw new Error("Invalid public Supabase configuration for the VELYX account page");
  }
  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>VELYX – Konto löschen</title>
<style>
  :root { color-scheme: light; font: 1rem/1.55 system-ui, sans-serif; color: #143633; background: #f5f3eb; }
  body { margin: 0; }
  main { max-width: 34rem; padding: 2rem 1.25rem; margin: auto; }
  h1 { font: 2.4rem/1.1 Georgia, serif; margin: 1rem 0; }
  form { padding: 1.25rem; background: #fdfbf6; border: 1px solid #d0d9ce; border-radius: 1rem; }
  label { display: block; margin-bottom: 1rem; }
  input:not([type=checkbox]) { box-sizing: border-box; display: block; width: 100%; padding: .65rem; margin-top: .25rem; font: inherit; }
  button { color: white; background: #8a3029; border: 0; border-radius: .5rem; padding: .7rem 1rem; font: inherit; cursor: pointer; }
  :disabled { opacity: .55; cursor: default; }
  output { display: block; min-height: 1.5rem; margin-top: .75rem; }
</style>
<script defer src="/account/delete.js"></script>
</head>
<body>
<main data-auth-origin="${supabaseOrigin}" data-key="${publishableKey}">
<strong>VELYX</strong>
<h1>Konto löschen</h1>
<p>Du kannst dein VELYX-Konto auch hier im Browser endgültig löschen. Damit werden deine Kontodaten gelöscht.</p>
<form>
  <label>E-Mail-Adresse <input name="email" type="email" autocomplete="username" maxlength="254" required></label>
  <label>VELYX-Passwort <input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
  <label><input name="confirm" type="checkbox" required> Ich möchte mein VELYX-Konto endgültig löschen.</label>
  <button type="submit" disabled>Konto endgültig löschen</button>
  <output aria-live="polite" role="status"></output>
</form>
<noscript>Aktiviere JavaScript, um dein Konto zu löschen.</noscript>
</main>
</body>
</html>`;
  return (request, response) => {
    const pathname = request.url?.split("?")[0];
    if (pathname !== "/account/delete" && pathname !== "/account/delete.js") return false;
    const isScript = pathname.endsWith(".js");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Content-Security-Policy", `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src ${supabaseOrigin}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    response.setHeader("Content-Type", isScript ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8");
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return true;
    }
    response.writeHead(200).end(request.method === "HEAD" ? undefined : isScript ? script : html);
    return true;
  };
}
