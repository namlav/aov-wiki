/** Extract client IP from Cloudflare / reverse-proxy headers. */
export function getClientIp(request: Request): string {
	const cfIp = request.headers.get("cf-connecting-ip")?.trim();
	if (cfIp) return cfIp;
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",")[0]?.trim();
		if (first) return first;
	}
	return "unknown";
}

/** Create an in-memory sliding-window IP rate limiter. */
export function createIpRateLimiter(windowMs: number, maxRequests: number) {
	const store = new Map<string, number[]>();

	return function isRateLimited(request: Request, now = Date.now()): boolean {
		const ip = getClientIp(request);
		const cutoff = now - windowMs;

		for (const [key, timestamps] of store.entries()) {
			const active = timestamps.filter((t) => t > cutoff);
			if (active.length === 0) {
				store.delete(key);
			} else if (active.length !== timestamps.length) {
				store.set(key, active);
			}
		}

		const recent = (store.get(ip) ?? []).filter((t) => t > cutoff);
		if (recent.length >= maxRequests) {
			store.set(ip, recent);
			return true;
		}
		recent.push(now);
		store.set(ip, recent);
		return false;
	};
}
