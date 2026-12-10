const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const maxPasswordAge = 5 * 60;

function hasRecentPasswordSignIn(token, userId, now) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(base64));
    return claims.sub === userId && Array.isArray(claims.amr) && claims.amr.some(({ method, timestamp }) =>
      method === "password" && Number.isInteger(timestamp) && timestamp <= now + 15 && timestamp >= now - maxPasswordAge
    );
  } catch {
    return false;
  }
}

export function createDeleteAccountHandler({
  supabaseUrl, publicKey, serviceKey, webOrigin, fetcher = fetch,
}) {
  return async (request) => {
    const headers = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    });
    const reply = (status, code) => Response.json({ code }, { status, headers });
    const origin = request.headers.get("Origin");
    if (origin && origin !== webOrigin) return reply(403, "origin_denied");
    if (origin) headers.set("Access-Control-Allow-Origin", origin);
    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info");
      headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") return reply(405, "method_not_allowed");
    const authorization = request.headers.get("Authorization") ?? "";
    const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(authorization)?.[1];
    if (!token || token.length > 8192) return reply(401, "unauthorized");
    if (!supabaseUrl || !publicKey || !serviceKey) return reply(503, "deletion_unavailable");

    try {
      const identity = await fetcher(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: publicKey, Authorization: authorization },
        signal: AbortSignal.timeout(8000),
      });
      if (!identity.ok) return reply(identity.status >= 500 ? 503 : 401, "unauthorized");
      const user = await identity.json();
      if (!uuid.test(user.id) || user.role !== "authenticated" || user.is_anonymous || !user.email_confirmed_at) {
        return reply(403, "unauthorized");
      }
      // The Auth server has authenticated this JWT. Use its method and timestamp to require reauthentication.
      if (!hasRecentPasswordSignIn(token, user.id, Math.floor(Date.now() / 1000))) {
        return reply(403, "recent_password_required");
      }
      const deletion = await fetcher(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, {
        method: "DELETE",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          "X-Supabase-Api-Version": "2024-01-01",
        },
        body: JSON.stringify({ should_soft_delete: false }),
        signal: AbortSignal.timeout(8000),
      });
      if (!deletion.ok) {
        const failure = await deletion.json().catch(() => null);
        if (deletion.status !== 404 || (failure?.code ?? failure?.error_code) !== "user_not_found") {
          return reply(503, "deletion_unavailable");
        }
      }
      return new Response(null, { status: 204, headers });
    } catch {
      return reply(503, "deletion_unavailable");
    }
  };
}
