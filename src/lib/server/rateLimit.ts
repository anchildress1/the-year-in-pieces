export function perMinute(limit: number) {
  let resetAt = 0;
  let used = 0;
  return function retryAfter() {
    const now = Date.now();
    if (now >= resetAt) {
      resetAt = now + 60_000;
      used = 0;
    }
    if (used >= limit) return Math.ceil((resetAt - now) / 1000);
    used++;
    return 0;
  };
}
