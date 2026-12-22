import { createHash, timingSafeEqual } from "node:crypto";

// Only the fingerprint belongs in the repository. The invitation opens the
// sign-in screen. Firebase and the existing server-side permissions still apply.
const fingerprint = Buffer.from(
  "2533d957d2a48eb0418b3817e12b9a875cf288fe9ca4f6c4dfc698bf10c660f2",
  "hex",
);
const cookieName = "__Host-yds-entry";

function valid(token?: string) {
  return (
    !!token &&
    /^[A-Za-z0-9_-]{43}$/.test(token) &&
    timingSafeEqual(createHash("sha256").update(token).digest(), fingerprint)
  );
}

export function staffEntry(request: Request): Response | null {
  const path = new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "");
  if (!["/admin", "/auth", "/login", "/staff-entry"].includes(path)) return null;

  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  });
  const missing = () => new Response("Page not found", { status: 404, headers });
  const token = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((part) => part.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);

  if (path !== "/staff-entry") return valid(token) && path !== "/login" ? null : missing();
  const empty = () => new Response(null, { status: 204, headers });
  if (request.method === "HEAD") return valid(token) ? empty() : missing();

  if (request.method === "POST") {
    const invite = request.headers.get("x-yds-entry");
    if (request.headers.get("sec-fetch-site") !== "same-origin") return missing();
    if (invite !== "close" && !valid(invite ?? undefined)) return missing();
    const value = invite === "close" ? "; Max-Age=0" : invite;
    headers.set(
      "Set-Cookie",
      cookieName + "=" + value + "; Path=/; Secure; HttpOnly; SameSite=Lax",
    );
    return empty();
  }

  if (request.method !== "GET") return missing();
  // Use a fragment, never a query parameter. Scrub it before loading the app,
  // analytics, fonts or any third-party scripts.
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    "default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  );
  return new Response(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>YDS</title>' +
      '<script>const key=location.hash.slice(1);history.replaceState(null,"","/staff-entry");' +
      'if(!/^[A-Za-z0-9_-]{43}$/.test(key))location.replace("/");' +
      'else fetch("/staff-entry",{method:"POST",headers:{"x-yds-entry":key}})' +
      '.then(r=>location.replace(r.status===204?"/auth":"/")).catch(()=>location.replace("/"));</script>',
    { headers },
  );
}
