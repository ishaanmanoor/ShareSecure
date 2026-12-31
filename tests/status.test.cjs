// /api/status passes on StatusLite's public results and nothing about the visitor.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('/api/status gives the results, or a plain error', async t => {
  const source = fs.readFileSync(path.join(__dirname, '../functions/api/status.js'), 'utf8');
  const { onRequestGet } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  const request = new Request('https://site.test/api/status', { headers: { Cookie: 'session=secret', 'CF-Connecting-IP': '203.0.113.9' } });

  const fetched = t.mock.method(globalThis, 'fetch', async () => Response.json({ overall: 'operational' }));
  const ok = await onRequestGet({ request });
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { overall: 'operational' });
  const [url, options] = fetched.mock.calls[0].arguments;
  assert.equal(url, 'https://raw.githubusercontent.com/ishaanmanoor/ShareSecure/status-data/status.json');
  assert.equal(options.headers, undefined, 'nothing about the visitor is sent to GitHub');

  for (const broken of [async () => new Response('', { status: 404 }), async () => new Response('<html>'), async () => { throw new Error('offline'); }]) {
    fetched.mock.mockImplementation(broken);
    const res = await onRequestGet({ request });
    assert.equal(res.status, 502);
    assert.ok((await res.json()).error);
  }
});
