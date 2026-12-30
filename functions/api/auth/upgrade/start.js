// POST /api/auth/upgrade/start { blinded } — an older, password-hash account
// moving to sign-in where the server never sees the password. Needs the
// session it just got from signing in the old way.
import { getDb, verifyToken } from '../../../_turso.js';
import { startRecord, ensureAuthTables, attemptKeys, tooManyTries, readJson, fail } from '../../../_auth.js';

export async function onRequestPost(context) {
  const auth = await verifyToken(context.request.headers.get('Authorization'), context.env);
  if (!auth) return fail('Sign in first.', 401);
  const body = await readJson(context.request);
  const db = getDb(context.env);
  await ensureAuthTables(db);
  // as in password/start: each answer is worth a guess, so it counts as one
  const user = (await db.execute({ sql: 'SELECT opaque_record FROM users WHERE id = ?', args: [auth.userId] })).rows[0];
  if (!user || user.opaque_record) return fail('This account already signs in without sending its password.', 409);
  if (await tooManyTries(db, await attemptKeys(context.request, auth.username, context.env), context)) {
    return fail('Too many attempts. Try again in a few minutes.', 429);
  }
  try {
    return Response.json(await startRecord(context.env, auth.username, body?.blinded));
  } catch {
    return fail('That request is malformed.');
  }
}
