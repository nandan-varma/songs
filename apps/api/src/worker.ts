import app from "./index.js";

interface CacheLike {
	match(request: Request): Promise<Response | undefined>;
	put(request: Request, response: Response): Promise<void>;
}

export interface WorkerContext {
	waitUntil(promise: Promise<unknown>): void;
}

const FRESH_MS = 300_000;
const NOT_FOUND_FRESH_MS = 3_600_000;
const STALE_MS = 3_600_000;
const CACHE_TTL_SECONDS = 86_400;
const STORED_AT = "x-worker-stored-at";
const FRESH_UNTIL = "x-worker-fresh-until";
const STALE_UNTIL = "x-worker-stale-until";
const ORIGINAL_CACHE_CONTROL = "x-worker-cache-control";

function defaultCache(): CacheLike | null {
	const workersCaches = (globalThis as { caches?: { default?: CacheLike } })
		.caches;
	return workersCaches?.default ?? null;
}

function cacheKey(request: Request): Request {
	const url = new URL(request.url);
	url.hash = "";
	return new Request(url, { method: "GET" });
}

function cacheable(response: Response): boolean {
	return (
		(response.status === 200 || response.status === 404) &&
		(response.headers.get("content-type") ?? "").includes("application/json") &&
		response.headers.has("cache-control") &&
		!(response.headers.get("cache-control") ?? "").includes("no-store")
	);
}

function storedResponse(response: Response, now: number): Response {
	const headers = new Headers(response.headers);
	const freshMs = response.status === 404 ? NOT_FOUND_FRESH_MS : FRESH_MS;
	const original = response.headers.get("cache-control") ?? "";
	headers.set("cache-control", `public, max-age=${CACHE_TTL_SECONDS}`);
	headers.set(STORED_AT, String(now));
	headers.set(FRESH_UNTIL, String(now + freshMs));
	headers.set(STALE_UNTIL, String(now + freshMs + STALE_MS));
	headers.set(ORIGINAL_CACHE_CONTROL, original);
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}

function exposedResponse(stored: Response): Response {
	const headers = new Headers(stored.headers);
	const original = headers.get(ORIGINAL_CACHE_CONTROL) ?? "";
	for (const name of [
		STORED_AT,
		FRESH_UNTIL,
		STALE_UNTIL,
		ORIGINAL_CACHE_CONTROL,
	]) {
		headers.delete(name);
	}
	if (original) headers.set("cache-control", original);
	return new Response(stored.body, {
		status: stored.status,
		statusText: stored.statusText,
		headers,
	});
}

function runBackground(ctx: WorkerContext, task: Promise<unknown>) {
	ctx.waitUntil(
		task.catch((error) => {
			console.error("worker background task failed", error);
		}),
	);
}

async function fetchAndStore(
	request: Request,
	env: unknown,
	ctx: WorkerContext,
	cache: CacheLike,
	key: Request,
	now: number,
): Promise<Response> {
	const response = await app.fetch(request, env as never, ctx as never);
	if (cacheable(response)) {
		const stored = storedResponse(response.clone(), now);
		const put = cache.put(key, stored).catch((error) => {
			console.error("worker cache put failed", error);
		});
		ctx.waitUntil(put);
	}
	return response;
}

export async function handleRequest(
	request: Request,
	env: unknown,
	ctx: WorkerContext,
	cache: CacheLike | null = defaultCache(),
): Promise<Response> {
	const url = new URL(request.url);
	if (!cache || request.method !== "GET" || url.pathname === "/api/download") {
		return app.fetch(request, env as never, ctx as never);
	}

	const key = cacheKey(request);
	const now = Date.now();
	let hit: Response | undefined;
	try {
		hit = await cache.match(key);
	} catch (error) {
		console.error("worker cache match failed", error);
	}

	const freshUntil = Number(hit?.headers.get(FRESH_UNTIL) ?? 0);
	const staleUntil = Number(hit?.headers.get(STALE_UNTIL) ?? 0);
	if (hit && now < freshUntil) return exposedResponse(hit);

	if (hit && now < staleUntil) {
		runBackground(
			ctx,
			fetchAndStore(request, env, ctx, cache, key, Date.now()),
		);
		return exposedResponse(hit);
	}

	return fetchAndStore(request, env, ctx, cache, key, now);
}

export default {
	fetch(request: Request, env: unknown, ctx: WorkerContext) {
		return handleRequest(request, env, ctx);
	},
};
