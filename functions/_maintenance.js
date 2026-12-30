// The hosted site's off switch. While DOWN is true every page and API call gets
// a 503 and no other code runs, so nothing reaches the database. Set it to
// false and push main to open the site again. Self-hosted copies never use this.
export const DOWN = false;

// The page's own icons still load, so it looks like ShareSecure.
const ICONS = new Set(['/rosette.svg', '/favicon.ico', '/apple-touch-icon.png']);

const MESSAGE = 'ShareSecure is down for maintenance. Please try again later.';

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <title>Down for maintenance | ShareSecure</title>
  <style>
    :root { --bg:#fff; --text:#1a1a1a; --muted:#5c5c5c; }
    @media (prefers-color-scheme: dark) { :root { --bg:#121212; --text:#f2f2f2; --muted:#a8a8a8; } }
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); color:var(--text); font-family:system-ui,sans-serif; }
    main { max-width:420px; padding:24px; text-align:center; }
    h1 { margin:20px 0 8px; font-size:24px; }
    p { margin:0; color:var(--muted); line-height:1.5; }
  </style>
</head>
<body>
  <main>
    <img src="/rosette.svg" alt="" width="40" height="40" />
    <h1>Down for maintenance</h1>
    <p>ShareSecure is offline for now. Sharing, sign-in and links will work again when it’s back.</p>
  </main>
</body>
</html>
`;

// The answer to give while the site is down, or null for the page's icons.
export function maintenance(request) {
  const { pathname } = new URL(request.url);
  if (ICONS.has(pathname)) return null;
  const wantsPage = !pathname.startsWith('/api/') && (request.headers.get('Accept') || '').includes('text/html');
  const init = { status: 503, headers: { 'Retry-After': '3600' } };
  if (!wantsPage) return Response.json({ error: MESSAGE }, init);
  init.headers['Content-Type'] = 'text/html; charset=utf-8';
  return new Response(PAGE, init);
}
