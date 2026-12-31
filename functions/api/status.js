// GET /api/status: the results of the checks StatusLite runs on GitHub
// (.github/workflows/statuslite.yml), for the page at /status. The site fetches
// them itself, so GitHub never sees who is looking and pages still only connect
// to ShareSecure. Nothing from the visitor's request is passed on.
const RESULTS = 'https://raw.githubusercontent.com/ishaanmanoor/ShareSecure/status-data/status.json';

export async function onRequestGet() {
  try {
    const res = await fetch(RESULTS, { signal: AbortSignal.timeout(5000), cf: { cacheTtl: 60, cacheEverything: true } });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return Response.json(await res.json());
  } catch {
    return Response.json({ error: 'The results can’t be loaded right now.' }, { status: 502 });
  }
}
