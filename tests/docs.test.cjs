// The terms and README state limits the code sets. When one changes in the
// code, this fails until the pages say the same.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const number = (file, pattern) => {
  const found = read(file).match(pattern);
  assert.ok(found, `${file}: ${pattern} not found`);
  return Number(found[1]);
};

test('the limits in the terms are the ones in the code', () => {
  const terms = read('public/terms.html');
  const uploads = number('functions/_tokens.js', /DAILY = \{ upload: (\d+)/);
  const sends = number('functions/_tokens.js', /DAILY = \{.*send: (\d+)/);
  const open = number('functions/_requests.js', /MAX_OPEN = (\d+)/);
  const waiting = number('functions/_requests.js', /MAX_WAITING = (\d+)/);
  const stored = number('functions/_requests.js', /MAX_STORED = (\d+)/);
  const megabytes = number('public/sealed.js', /MAX_FILE = (\d+) \* 1024 \* 1024/);
  for (const line of [
    `share ${uploads} files and send ${sends} a day`,
    `keep ${open} file requests open`,
    `At most ${waiting} files can wait in an inbox`,
    `have ${stored} files from its requests stored at once`,
    `up to ${megabytes} MB each`,
  ]) assert.ok(terms.includes(line), `the terms should say “${line}”`);
  assert.ok(read('README.md').includes(`${uploads} uploads a day, ${megabytes} MB each`));
});
