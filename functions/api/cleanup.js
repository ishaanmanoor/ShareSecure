// POST /api/cleanup — erases what has expired: files first, then everything
// else with an end date. The site also clears things as people use it; this is
// for when nobody does (.github/workflows/cleanup.yml calls it every hour).
//
// It needs no secret: it takes nothing, tells nothing, and can only erase what
// is already past its time, so it doesn't matter who calls it.
import { getDb } from '../_turso.js';
import { overPublicLimit, fail, WINDOW_MS, LOGIN_TTL_MS } from '../_auth.js';
import { today } from '../_tokens.js';
import { KEEP_MS } from '../_burn.js';
import { endIdleTokens } from '../_mcp.js';

export async function onRequestPost(context) {
  const limited = await overPublicLimit(context, 'cleanup');
  if (limited) return limited;
  const db = getDb(context.env);
  const now = Date.now(), ago = ms => new Date(now - ms).toISOString();
  const jobs = [
    ['DELETE FROM files WHERE expires_at <= ?', ago(0)],
    ['DELETE FROM file_requests WHERE expires_at < ?', ago(0)],
    ['DELETE FROM agent_held WHERE expires_at < ?', ago(0)],
    ['DELETE FROM mcp_tickets WHERE expires_at < ?', ago(0)],
    ['DELETE FROM mcp_uploads WHERE expires_at < ?', ago(0)],
    ['DELETE FROM mcp_upload_chunks WHERE upload_hash NOT IN (SELECT upload_hash FROM mcp_uploads)'],
    ['DELETE FROM burned_links WHERE burned_at < ?', ago(KEEP_MS)],
    ['DELETE FROM send_log WHERE sent_at < ?', ago(24 * 60 * 60 * 1000)],
    ['DELETE FROM login_attempts WHERE first_at <= ?', now - WINDOW_MS],
    ['DELETE FROM login_used WHERE at < ?', now - LOGIN_TTL_MS],
    ['DELETE FROM token_spent WHERE day < ?', today() - 2],
    ['DELETE FROM token_issued WHERE day < ?', today() - 2],
  ];
  let failed = 0;
  const problem = err => {
    // a table nobody has needed yet has nothing to erase
    if (/no such table/i.test(err.message)) return;
    failed++;
    console.error('cleanup:', err.message);
  };
  // one at a time, so one that fails doesn't stop the rest
  for (const [sql, ...args] of jobs) await db.execute({ sql, args }).catch(problem);
  await endIdleTokens(context.env).catch(problem);
  return failed ? fail('Some of it couldn’t be erased.', 500) : Response.json({ ok: true });
}
