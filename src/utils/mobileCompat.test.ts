import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSafeTimeoutSignal,
  scrollPageToTop,
  shouldDefaultExpandVmStream,
} from './mobileCompat';

test('scrollPageToTop invokes numeric (0, 0) signature without throwing on older ScrollBehavior engines', () => {
  const calls: unknown[][] = [];
  const fakeWindow = {
    scrollTo: (...args: unknown[]) => {
      calls.push(args);
    },
  } as unknown as Pick<Window, 'scrollTo'>;

  scrollPageToTop(fakeWindow);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], [0, 0]);
});

test('createSafeTimeoutSignal aborts cleanly without relying on AbortSignal.timeout', async () => {
  const { signal, cleanup } = createSafeTimeoutSignal(25);
  assert.equal(signal.aborted, false);
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(signal.aborted, true);
  cleanup();
});

test('shouldDefaultExpandVmStream collapses VM panel on Huawei 360px mobile and expands on desktop', () => {
  assert.equal(shouldDefaultExpandVmStream(360), false);
  assert.equal(shouldDefaultExpandVmStream(412), false);
  assert.equal(shouldDefaultExpandVmStream(767), false);
  assert.equal(shouldDefaultExpandVmStream(768), true);
  assert.equal(shouldDefaultExpandVmStream(1440), true);
});
