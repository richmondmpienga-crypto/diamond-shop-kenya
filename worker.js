async function verifyAdminSession(request, env) {
  if (!env.ADMIN_SESSION_SECRET) return false;

  const cookie = request.headers.get("Cookie") || "";

  const match = cookie.match(
    /(?:^|;\s*)__Host-admin_session=([^;]+)/
  );

  if (!match) return false;

  const parts = match[1].split(".");

  if (
    parts.length !== 3 ||
    !/^\d+$/.test(parts[0]) ||
    !/^[a-f0-9]{64}$/.test(parts[2]) ||
    Number(parts[0]) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.ADMIN_SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signature = Uint8Array.from(
    parts[2].match(/.{2}/g),
    hex => parseInt(hex, 16)
  );

  return crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const json = (data, status = 200) =>
      Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store"
        }
      });

    try {

      if (
  /^\/admin(?:\.html)?\/?$/i.test(
    decodeURIComponent(url.pathname)
  )
) {
  const authenticated =
    await verifyAdminSession(request, env);

  if (!authenticated) {
    return new Response(null, {
      status: 302,
      headers: {
        "Location": "/login.html",
        "Cache-Control": "no-store"
      }
    });
  }

  const response = await env.ASSETS.fetch(request);
  const secured = new Response(response.body, response);
  secured.headers.set("Cache-Control", "no-store");
  return secured;
}

            if (
        url.pathname.startsWith("/api/admin/") &&
        url.pathname !== "/api/admin/login"
      ) {
        const authenticated = await verifyAdminSession(request, env);

        if (!authenticated) {
          return json({
            authenticated: false,
            error: "Unauthorized"
          }, 401);
        }
      }
      if (url.pathname === "/api/health") {
        if (!env.DB) {
          return json({
            status: "Database not connected"
          }, 503);
        }

        await env.DB.prepare("SELECT 1").first();

        return json({
          shop: "Diamond Shop Kenya",
          status: "Online",
          database: "Connected"
        });
      }

      if (url.pathname === "/api/products") {
        if (request.method !== "GET") {
          return json({
            error: "Method not allowed"
          }, 405);
        }

        const { results } = await env.DB.prepare(
          `SELECT id, name, category, description,
           price, stock, image
           FROM products
           WHERE active = 1
           ORDER BY id DESC`
        ).all();

        return json(results);
      }

      
      if (url.pathname === "/api/admin/login") {
        if (request.method !== "POST") {
          return json({ error: "Method not allowed" }, 405);
        }

        if (!env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET) {
          return json({ error: "Admin login not configured" }, 503);
        }

        const body = await request.json().catch(() => ({}));
        const password = body.password;

        if (typeof password !== "string" || password.length > 1024) {
          return json({ error: "Invalid credentials" }, 401);
        }

        const bytes = new TextEncoder().encode(password);
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        const hash = Array.from(new Uint8Array(digest))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");

        const expected = env.ADMIN_PASSWORD_HASH.trim().toLowerCase();

        if (!/^[a-f0-9]{64}$/.test(expected)) {
          return json({ error: "Admin login not configured" }, 503);
        }

        let difference = 0;
        for (let i = 0; i < 64; i++) {
          difference |= hash.charCodeAt(i) ^ expected.charCodeAt(i);
        }

        if (difference !== 0) {
          return json({ error: "Invalid credentials" }, 401);
        }
const expires = Math.floor(Date.now() / 1000) + 28800;

const token = `${expires}.${crypto.randomUUID()}`;

const key = await crypto.subtle.importKey(
  "raw",
  new TextEncoder().encode(env.ADMIN_SESSION_SECRET),
  { name: "HMAC", hash: "SHA-256" },
  false,
  ["sign"]
);

const signature = await crypto.subtle.sign(
  "HMAC",
  key,
  new TextEncoder().encode(token)
);

const signed = Array.from(new Uint8Array(signature))
  .map(b => b.toString(16).padStart(2, "0"))
  .join("");

return Response.json(
  { message: "Login successful" },
  {
    headers: {
      "Cache-Control": "no-store",
      "Set-Cookie": `__Host-admin_session=${token}.${signed}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`
    }
  }
);
      }

if (url.pathname === "/api/admin/session") {
  const cookie = request.headers.get("Cookie") || "";

  const match = cookie.match(
    /(?:^|;\s*)__Host-admin_session=([^;]+)/
  );

  if (!match || !env.ADMIN_SESSION_SECRET) {
    return json({ authenticated: false }, 401);
  }

  const parts = match[1].split(".");

  if (
    parts.length !== 3 ||
    !/^\d+$/.test(parts[0]) ||
    !/^[a-f0-9]{64}$/.test(parts[2]) ||
    Number(parts[0]) <= Math.floor(Date.now() / 1000)
  ) {
    return json({ authenticated: false }, 401);
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.ADMIN_SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signature = Uint8Array.from(
    parts[2].match(/.{2}/g),
    hex => parseInt(hex, 16)
  );

  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );

  return json(
    { authenticated: valid },
    valid ? 200 : 401
  );
}      
      
      if (url.pathname.startsWith("/api/")) {
        return json({
          error: "Endpoint not found"
        }, 404);
      }

      return env.ASSETS.fetch(request);

    } catch (error) {
      console.error(error.message);

      return json({
        error: "Server operation failed"
      }, 500);
    }
  }
};
