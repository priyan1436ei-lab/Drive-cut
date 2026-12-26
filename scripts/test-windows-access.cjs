const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

test('Windows Unicode path, NTFS read denial and restored access', { skip: process.platform !== 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drivecut access '));
  const file = path.join(dir, 'தமிழ் clip.mp4');
  const sid = execFileSync('whoami', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' }).match(/S-1-[0-9-]+/)[0];
  try {
    fs.writeFileSync(file, 'fixture');
    assert.equal(fs.readFileSync(file, 'utf8'), 'fixture');
    execFileSync('icacls', [file, '/deny', '*' + sid + ':(RD)']);
    try {
      assert.throws(() => fs.readFileSync(file), e => ['EACCES', 'EPERM'].includes(e.code));
    } finally {
      execFileSync('icacls', [file, '/remove:d', '*' + sid]);
    }
    assert.equal(fs.readFileSync(file, 'utf8'), 'fixture');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
