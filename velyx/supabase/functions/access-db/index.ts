const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const auth = { apikey: serviceKey, Authorization: "Bearer " + serviceKey };
const digest = (value: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

Deno.serve(async (request) => {
  const supplied = request.headers.get("x-velyx-db-token") || "";
  if (request.method !== "POST" || !/^[0-9a-f]{64}$/.test(supplied)) return new Response(null, { status: 401 });
  try {
    const configUrl = new URL("/rest/v1/velyx_access_gateway?select=token_hash&id=eq.true", url);
    const config = await fetch(configUrl, { headers: auth, signal: AbortSignal.timeout(5000) });
    if (!config.ok) return new Response(null, { status: 503 });
    const hash = (await config.json())[0]?.token_hash;
    if (typeof hash !== "string") return new Response(null, { status: 503 });
    const actual = new Uint8Array(await digest(supplied));
    let difference = 0;
    for (let i = 0; i < actual.length; i++) {
      difference |= actual[i] ^ parseInt(hash.slice(i * 2, i * 2 + 2), 16);
    }
    if (difference) return new Response(null, { status: 401 });
    const raw = await request.text();
    if (raw.length > 8192) return new Response(null, { status: 413 });
    const { path, method, query, prefer, body } = JSON.parse(raw);
    const rpc = path === "/rest/v1/rpc/velyx_trial_access" && method === "POST";
    const billing = path === "/rest/v1/velyx_billing" && ["GET", "POST", "PATCH"].includes(method);
    if (!rpc && !billing) return new Response(null, { status: 404 });
    const dest = new URL(path, url);
    if (query) dest.search = new URLSearchParams(query).toString();
    const upstream = await fetch(dest, {
      method,
      headers: { ...auth, "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) },
      body: method === "GET" ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) return new Response(null, { status: 503 });
    if (upstream.status === 204 || upstream.headers.get("content-length") === "0") {
      return new Response(null, { status: 204 });
    }
    return new Response(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return new Response(null, { status: 503 });
  }
});
