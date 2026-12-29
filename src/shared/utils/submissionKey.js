/**
 * Idempotency keys for "must not happen twice" submissions (e.g. donations).
 *
 * The key stays the same while an identical submission's outcome is unknown
 * (timeout, lost connection, server error), so pressing the button again gets
 * the original result from the server. Changed details, or a definite answer
 * (see `settle`), start a new key.
 */
const randomUuid = () => {
  // randomUUID only exists on https/localhost; getRandomValues is everywhere.
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
};

export const createSubmissionKeys = () => {
  let current = null;
  return {
    keyFor(details) {
      const fingerprint = JSON.stringify(details);
      if (current?.fingerprint !== fingerprint) current = { fingerprint, key: randomUuid() };
      return current.key;
    },
    /** Call after each attempt; pass the error if it failed. */
    settle(error) {
      const outcomeUnknown = error && !(error.status >= 400 && error.status < 500);
      if (!outcomeUnknown) current = null;
    },
  };
};
