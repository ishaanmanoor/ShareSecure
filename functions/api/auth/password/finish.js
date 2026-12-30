// POST /api/auth/password/finish { state, client_mac, record, private_key_box }
// Changes the signed-in account's password. It needs a fresh proof of the
// current one, made the same way as signing in, so a stolen session isn't
// enough. The private key arrives locked again with the new password's export
// key, and is saved in the same step as the new record: with only one of them,
// the account couldn't open its files. Every other session ends.
import { getDb, verifyToken, signToken } from '../../../_turso.js';
import { recordFrom, checkProof, knownValue, attemptKeys, forgiveTries, readJson, fail } from '../../../_auth.js';
import { isSealed } from '../../../../public/sealed.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyToken(request.headers.get('Authorization'), env);
  if (!auth) return fail('Sign in first.', 401);
  const body = await readJson(request);
  const record = recordFrom(body);
  const box = body?.private_key_box ?? null;
  if (!record || (box !== null && (!isSealed(box) || box.length > 1000))) return fail('That request is malformed.');

  const user = await checkProof(context, body);
  if (user instanceof Response || user.id !== auth.userId) return fail('Wrong password', 403);
  // an account with a key has to lock it again, and one without has nothing to lock
  if (Boolean(user.private_key_box) !== Boolean(box)) return fail('Your key has to be locked with the new password too. Sign in again, then try once more.', 409);

  const db = getDb(env);
  // only if nothing else changed the account since the proof was checked
  const row = (await db.execute({
    sql: `UPDATE users SET opaque_record = ?, private_key_box = ?, session_epoch = COALESCE(session_epoch, 0) + 1
          WHERE id = ? AND COALESCE(session_epoch, 0) = ? AND private_key_box IS ? RETURNING session_epoch`,
    args: [record, box, user.id, Number(user.session_epoch) || 0, user.private_key_box ?? null]
  })).rows[0];
  if (!row) return fail('Something else changed your account just now. Try again.', 409);
  await forgiveTries(db, await attemptKeys(request, user.username, env, 'login', user.known));
  await forgiveTries(db, await attemptKeys(request, user.username, env, 'password'));
  return Response.json({
    changed: true,
    token: await signToken({ username: user.username, userId: user.id, ep: Number(row.session_epoch) }, env),
    username: user.username,
    known: await knownValue({ id: user.id, session_epoch: row.session_epoch }, env),
  });
}
