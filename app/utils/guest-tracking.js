const storageKey = 'brasa:last-guest-order';

export function validTrackingCode(code) {
  return typeof code === 'string' && /^[a-f0-9]{64}$/.test(code);
}

export function createTrackingCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function rememberTrackingCode(code) {
  try {
    sessionStorage.setItem(storageKey, code);
  } catch {
    // The private link also works with storage disabled.
  }
}

export function readTrackingCode() {
  try {
    return sessionStorage.getItem(storageKey);
  } catch {
    return null;
  }
}
