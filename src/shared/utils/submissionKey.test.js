import { describe, expect, it } from 'vitest';
import { createSubmissionKeys } from './submissionKey';

const details = { amount: '10.00', phone: '0244000000' };

describe('createSubmissionKeys', () => {
  it.each([undefined, 502])('reuses the key after an unknown outcome (status %s)', (status) => {
    const keys = createSubmissionKeys();
    const first = keys.keyFor(details);
    keys.settle(Object.assign(new Error('x'), { status }));
    expect(keys.keyFor({ ...details })).toBe(first);
  });

  it('starts a new key after success, a rejection, or changed details', () => {
    const keys = createSubmissionKeys();
    const seen = new Set([keys.keyFor(details)]);
    keys.settle();
    seen.add(keys.keyFor(details));
    keys.settle(Object.assign(new Error('x'), { status: 400 }));
    seen.add(keys.keyFor(details));
    seen.add(keys.keyFor({ ...details, amount: '20.00' }));
    expect(seen.size).toBe(4);
    for (const key of seen) expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
