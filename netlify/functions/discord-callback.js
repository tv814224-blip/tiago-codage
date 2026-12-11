
import { env, sign, cookieValue, cookieOptions } from "./_shared.js";

function redirect(location, cookies = []) {
  const headers = new Headers({
    "Location": location,
    "Cache-Control": "no-store"
  });

  for (const cookie of cookies) {
    headers.append("Set-Cookie", cookie);
  }

  return new Response(null, { status: 302, headers });
}

export default async request => {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const stateCookie = cookieValue(request, "tc_oauth_state");

  const clearState = "tc_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";

  if (
    url.searchParams.get("error") ||
    !code ||
    !state ||
    !stateCookie ||
    state !== stateCookie
  ) {
    return redirect("/?error=oauth", [clearState]);
  }

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        client_id: env("DISCORD_CLIENT_ID"),
        client_secret: env("DISCORD_CLIENT_SECRET"),
        grant_type: "authorization_code",
        code,
        redirect_uri: env("DISCORD_REDIRECT_URI")
      })
    });

    const token = await tokenRes.json();

    if (!tokenRes.ok) {
      throw new Error("OAuth token error");
    }

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: {
        Authorization: `Bearer ${token.access_token}`
      }
    });

    const user = await userRes.json();

    if (!userRes.ok) {
      throw new Error("Discord user error");
    }

    const session = sign({
      user: {
        id: user.id,
        username: user.global_name || user.username,
        avatar: user.avatar
      },
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    });

    return redirect("/", [
      `tc_session=${encodeURIComponent(session)}; ${cookieOptions}`,
      clearState
    ]);
  } catch (error) {
    console.error("discord-callback:", error);
    return redirect("/?error=oauth", [clearState]);
  }
};
