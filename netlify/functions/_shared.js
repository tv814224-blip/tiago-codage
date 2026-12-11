
import crypto from "node:crypto";

export function json(statusCode, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

export function cookieValue(request, name) {
  const raw = request.headers.get("cookie") || "";
  const item = raw.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}

export function sign(value) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET manquant");
  const data = Buffer.from(JSON.stringify(value)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function unsign(token) {
  if (!token || !process.env.SESSION_SECRET) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const expected = crypto.createHmac("sha256", process.env.SESSION_SECRET).update(data).digest();
  let actual;
  try {
    actual = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }

  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;

  try {
    const value = JSON.parse(Buffer.from(data, "base64url").toString());
    if (value.exp < Date.now()) return null;
    return value;
  } catch {
    return null;
  }
}

export function getSession(request) {
  const session = unsign(cookieValue(request, "tc_session"));
  return session?.user ? session : null;
}

export const cookieOptions = "Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800";
export const clearCookie = "tc_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";

export function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Variable ${name} manquante`);
  return value;
}
