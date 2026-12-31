// Fills in /status from /api/status. Everything is set as text, never as HTML:
// incident titles come from GitHub issues.
const DAYS = 30;
const LATE_MS = 3 * 60 * 60 * 1000;

const HEADLINE = {
  operational: 'Everything is working',
  degraded: 'Some things are slow',
  partial_outage: 'Some things aren’t working',
  major_outage: 'ShareSecure is down',
  maintenance: 'Down for maintenance',
};
const STATE = { up: 'Working', degraded: 'Slow', down: 'Not working', maintenance: 'Maintenance', nodata: 'Not checked' };

const $ = id => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const known = state => (Object.hasOwn(STATE, state) ? state : 'nodata');
const day = date => new Date(date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' });

function ago(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 1) return 'just now';
  const [n, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 2880 ? [Math.round(minutes / 60), 'hour'] : [Math.round(minutes / 1440), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

function service(m) {
  const row = el('li', 'service');
  const name = el('div', 'service-name');
  name.append(el('h3', '', m.name));
  if (m.description) name.append(el('p', '', m.description));

  const days = m.days.slice(-DAYS);
  const measured = days.filter(d => d.uptime != null).length;
  const uptime = m.uptime['30d'];
  const bars = el('div', 'bars');
  bars.setAttribute('role', 'img');
  bars.setAttribute('aria-label', measured ? `${uptime}% up, checked on ${measured} of the last ${DAYS} days` : 'Not checked yet');
  for (const d of days) {
    const bar = el('span', known(d.status));
    bar.title = `${day(d.date)}: ${d.uptime == null ? 'not checked' : `${d.uptime}% up`}`;
    bars.append(bar);
  }

  const state = el('p', `service-state ${known(m.status)}`, STATE[known(m.status)]);
  row.append(name, bars, el('p', 'service-uptime', uptime == null ? '' : `${uptime}% up`), state);
  return row;
}

function incident(i) {
  const row = el('li', 'incident');
  let title = el('span', 'incident-title', i.title);
  if (String(i.url || '').startsWith('https://github.com/ishaanmanoor/ShareSecure/')) {
    title = el('a', 'incident-title', i.title);
    title.href = i.url;
    title.target = '_blank';
    title.rel = 'noopener noreferrer';
  }
  const over = ['resolved', 'completed'].includes(i.status);
  row.append(title, el('span', 'incident-when', `${i.start ? `${day(i.start)}, ` : ''}${over ? 'fixed' : 'not fixed yet'}`));
  return row;
}

try {
  const res = await fetch('/api/status', { cache: 'no-store' });
  if (!res.ok) throw new Error(`/api/status answered ${res.status}`);
  const status = await res.json();
  const age = Date.now() - Date.parse(status.generatedAt);
  $('headline').textContent = HEADLINE[status.overall] || 'Status';
  $('checked').textContent = `Last checked ${ago(age)}.${age > LATE_MS ? ' The checks are running late, so this may be out of date.' : ''}`;
  $('services').replaceChildren(...status.monitors.map(service));
  $('incidents').replaceChildren(...status.incidents.slice(0, 10).map(incident));
  $('no-incidents').hidden = status.incidents.length > 0;
  $('results').hidden = false;
} catch (err) {
  console.error(err);
  $('headline').textContent = 'The results didn’t load';
  $('checked').textContent = 'Reload the page to try again, or open the copy on GitHub below.';
}
