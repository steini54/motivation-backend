import { createDeleteAccountHandler } from "./handler.mjs";

Deno.serve(createDeleteAccountHandler({
  supabaseUrl: Deno.env.get("SUPABASE_URL"),
  publicKey: Deno.env.get("SUPABASE_ANON_KEY"),
  serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
  webOrigin: Deno.env.get("VELYX_DELETE_WEB_ORIGIN") || "https://velyx-api-production.up.railway.app",
}));
