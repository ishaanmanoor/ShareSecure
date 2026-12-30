// "Has signed in here": a value the server signs when you sign in, kept by
// this browser and sent only when you next sign in to that account. Tries with
// it are counted apart from everyone else's, so somebody guessing at your
// username can't use up yours. It isn't a session: it doesn't sign anyone in.
import { postWith } from './opaque.js';

const KEY = 'ss_known';
const nameOf = username => String(username || '').trim().toLowerCase();
function all() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

// value null forgets it (the account was deleted)
export function keepKnown(username, value) {
  const { [nameOf(username)]: _, ...rest } = all();
  if (value) rest[nameOf(username)] = value;
  try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch {}
}

// The `post` opaque.js wants, sending and keeping that value along the way.
const post = postWith((url, init) => fetch(url, init));
export async function send(path, body, headers) {
  const known = path === '/api/auth/login/start' && all()[nameOf(body.username)];
  const res = await post(path, known ? { ...body, known } : body, headers);
  if (res.data?.known) keepKnown(res.data.username, res.data.known);
  return res;
}
