// POST /api/auth/password/start { blinded } — the first half of making the
// signed-in account's new record. The new password never leaves the browser.
import { getDb, verifyToken } from '../../../_turso.js';
import { startRecord, ensureAuthTables, attemptKeys, tooManyTries, readJson, fail } from '../../../_auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyToken(request.headers.get('Authorization'), env);
  if (!auth) return fail('Sign in first.', 401);
  const body = await readJson(request);
  const db = getDb(env);
  await ensureAuthTables(db);
  // Each answer is what one guess at the current password needs, so it counts
  // as one: otherwise a stolen session could try as many as it liked. Counted
  // apart from sign-ins, which anyone can use up.
  if (await tooManyTries(db, await attemptKeys(request, auth.username, env, 'password'), context)) {
    return fail('Too many attempts. Try again in a few minutes.', 429);
  }
  try {
    return Response.json(await startRecord(env, auth.username, body?.blinded));
  } catch {
    return fail('That request is malformed.');
  }
}
