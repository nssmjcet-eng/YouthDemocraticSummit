import assert from "node:assert/strict";
import test from "node:test";
import { publicHome } from "../lib/public-home.server";

test("A burst of anonymous homepage requests shares one unpersonalized HTML render", async () => {
  let renders = 0;
  const render = (req: Request) => {
    renders++;
    assert.equal(req.headers.has("x-user"), false);
    return new Response("<html>Public</html>", { headers: { "content-type": "text/html" } });
  };
  const pages = await Promise.all(
    Array.from({ length: 400 }, async () => {
      const req = new Request("https://example.com/", { headers: { "x-user": "ignored" } });
      return (await publicHome(req, render)).text();
    }),
  );
  assert.equal(renders, 1);
  assert.ok(pages.every((html) => html === "<html>Public</html>"));
});

test("Private, session, query and non-home requests bypass the shared shell", async () => {
  for (const req of [
    new Request("https://example.com/", { headers: { cookie: "test=1" } }),
    new Request("https://example.com/", { headers: { authorization: "test" } }),
    new Request("https://example.com/", { method: "POST" }),
    new Request("https://example.com/?test=true"),
    new Request("https://example.com/results"),
    new Request("https://example.com/admin"),
  ]) {
    const response = await publicHome(req, (received) => {
      assert.equal(received, req);
      return new Response("fresh");
    });
    assert.equal(await response.text(), "fresh");
  }
  for (const key of ["set-cookie", "cache-control", "vary", "content-security-policy"]) {
    const req = new Request("https://" + key + ".example.com/");
    const response = await publicHome(req, (received) => {
      const body = received === req ? "<html>fresh</html>" : "<html>never share</html>";
      return new Response(body, { headers: { "content-type": "text/html", [key]: "private" } });
    });
    assert.equal(await response.text(), "<html>fresh</html>");
  }
});
