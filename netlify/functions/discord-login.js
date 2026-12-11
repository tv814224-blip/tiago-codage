
import crypto from "node:crypto";
import { env } from "./_shared.js";

export default async () => {
  const state = crypto.randomBytes(24).toString("hex");

  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", env("DISCORD_CLIENT_ID"));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", env("DISCORD_REDIRECT_URI"));
  url.searchParams.set("scope", "identify");
  url.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      "Location": url.toString(),
      "Set-Cookie": `tc_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      "Cache-Control": "no-store"
    }
  });
};
