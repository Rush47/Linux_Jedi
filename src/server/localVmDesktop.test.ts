import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOpenboxMenuXml,
  buildXtigervncArgs,
  LOCAL_VM_DESKTOP_NAME,
  LOCAL_VM_DISPLAY,
  LOCAL_VM_RFB_PORT,
  validateLocalVncPassword,
} from './localVmDesktop';

test('validateLocalVncPassword enforces minimum length and rejects control characters', () => {
  assert.equal(validateLocalVncPassword('').ok, false);
  assert.equal(validateLocalVncPassword('12345').ok, false);
  assert.equal(validateLocalVncPassword('abc\ndef').ok, false);

  const valid = validateLocalVncPassword('Harakiri');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.password, 'Harakiri');
  }
});

test('buildXtigervncArgs binds strictly to localhost with VncAuth password file', () => {
  const args = buildXtigervncArgs('/tmp/test_vnc.passwd', '1280x800');
  assert.equal(args[0], LOCAL_VM_DISPLAY);
  assert.equal(args.includes('-localhost'), true);
  assert.equal(args[args.indexOf('-localhost') + 1], 'yes');
  assert.equal(args[args.indexOf('-rfbport') + 1], String(LOCAL_VM_RFB_PORT));
  assert.equal(args[args.indexOf('-SecurityTypes') + 1], 'VncAuth');
  assert.equal(args[args.indexOf('-PasswordFile') + 1], '/tmp/test_vnc.passwd');
  assert.equal(args[args.indexOf('-BlacklistThreshold') + 1], '0');
  assert.equal(args[args.indexOf('-desktop') + 1], LOCAL_VM_DESKTOP_NAME);
  assert.equal(args.includes('None'), false);
});

test('buildOpenboxMenuXml outputs valid Openbox menu markup with Linux_Jedi terminal actions', () => {
  const xml = buildOpenboxMenuXml();
  assert.match(xml, /<openbox_menu/);
  assert.match(xml, /Linux_Jedi v18\.0/);
  assert.match(xml, /xterm/);
});
