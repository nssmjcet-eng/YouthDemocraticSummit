// Only the static homepage shell is shared. All publication, registration and
// account data is fetched separately. Render from a clean URL with no user headers.
type HomeShell = { html: string; headers: Headers };
let home: { url: string; until: number; render: Promise<HomeShell | null> } | undefined;

export async function publicHome(
  request: Request,
  render: (request: Request) => Promise<Response> | Response,
): Promise<Response> {
  const url = new URL(request.url);
  const headers = request.headers;
  if (
    import.meta.env?.DEV ||
    request.method !== "GET" ||
    url.pathname !== "/" ||
    url.search ||
    headers.has("authorization") ||
    headers.has("cookie") ||
    headers.has("range") ||
    headers.has("x-tsr-serverfn") ||
    !/text\/html|\*\/\*/i.test(headers.get("accept") ?? "*/*") ||
    /no-store|no-cache/i.test(headers.get("cache-control") ?? "")
  ) {
    return render(request);
  }

  if (!home || home.url !== url.href || home.until <= Date.now()) {
    const pending = async (): Promise<HomeShell | null> => {
      const response = await render(new Request(url, { headers: { accept: "text/html" } }));
      const h = response.headers;
      if (
        response.status !== 200 ||
        !h.get("content-type")?.includes("text/html") ||
        h.has("set-cookie") ||
        h.has("content-security-policy") ||
        h.has("content-encoding") ||
        h.has("vary") ||
        /private|no-store|no-cache/i.test(h.get("cache-control") ?? "")
      ) {
        await response.body?.cancel();
        return null;
      }
      const html = await response.text();
      if (!html.includes("</html>") || /\bnonce=/.test(html)) return null;
      return { html, headers: new Headers(h) };
    };
    const renderHome = pending();
    home = { url: url.href, until: Date.now() + 3000, render: renderHome };
    void renderHome.catch(() => {
      if (home?.render === renderHome) home = undefined;
    });
  }
  const shell = await home.render;
  return shell ? new Response(shell.html, { headers: shell.headers }) : render(request);
}
