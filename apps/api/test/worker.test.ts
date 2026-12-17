import { afterEach, describe, expect, it, vi } from "vitest";
import { handleRequest, type WorkerContext } from "../src/worker";
import { fixture, mockUpstream } from "./helpers";

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

class MemoryCache {
	private entries = new Map<string, Response>();

	async match(request: Request): Promise<Response | undefined> {
		return this.entries.get(request.url)?.clone();
	}

	async put(request: Request, response: Response): Promise<void> {
		this.entries.set(request.url, response.clone());
	}
}

function context() {
	const tasks: Promise<unknown>[] = [];
	const ctx: WorkerContext = {
		waitUntil(task) {
			tasks.push(Promise.resolve(task));
		},
	};
	return {
		ctx,
		async flush() {
			while (tasks.length > 0) {
				const current = tasks.splice(0);
				await Promise.all(current);
			}
		},
	};
}

describe("worker cache", () => {
	it("serves fresh cached responses without hitting the upstream again", async () => {
		vi.setSystemTime(new Date("2026-12-16T00:00:00Z"));
		const requests = mockUpstream({
			"song.getDetails": fixture("song-details"),
		});
		const cache = new MemoryCache();
		const { ctx, flush } = context();
		const request = new Request(
			"https://saavn-api.nandanvarma.com/api/songs/3IoDK8qI",
		);

		const first = await handleRequest(request, {}, ctx, cache);
		expect(first.status).toBe(200);
		expect(first.headers.get("cache-control")).toBe(
			"s-maxage=300, stale-while-revalidate",
		);
		expect(first.headers.get("x-worker-stale-until")).toBeNull();
		await flush();
		expect(requests).toHaveLength(1);

		const second = await handleRequest(
			new Request("https://saavn-api.nandanvarma.com/api/songs/3IoDK8qI"),
			{},
			ctx,
			cache,
		);
		expect(second.status).toBe(200);
		expect(second.headers.get("cache-control")).toBe(
			"s-maxage=300, stale-while-revalidate",
		);
		expect(second.headers.get("x-worker-stale-until")).toBeNull();
		await second.json();
		await flush();
		expect(requests).toHaveLength(1);
	});

	it("serves stale while refreshing in the background", async () => {
		vi.setSystemTime(new Date("2026-12-16T00:00:00Z"));
		const requests = mockUpstream({
			"song.getDetails": fixture("song-details"),
		});
		const cache = new MemoryCache();
		const { ctx, flush } = context();
		const url = "https://saavn-api.nandanvarma.com/api/songs/3IoDK8qI";

		await (await handleRequest(new Request(url), {}, ctx, cache)).json();
		await flush();
		expect(requests).toHaveLength(1);

		vi.setSystemTime(new Date("2026-12-16T00:05:01Z"));
		const stale = await handleRequest(new Request(url), {}, ctx, cache);
		expect(stale.status).toBe(200);
		expect(await stale.json()).toMatchObject({ success: true });
		await flush();
		expect(requests).toHaveLength(2);

		const refreshed = await handleRequest(new Request(url), {}, ctx, cache);
		expect(refreshed.status).toBe(200);
		await flush();
		expect(requests).toHaveLength(2);
	});

	it("does not cache non-GET requests", async () => {
		mockUpstream({});
		const cache = new MemoryCache();
		const { ctx } = context();
		const response = await handleRequest(
			new Request("https://saavn-api.nandanvarma.com/api/songs/3IoDK8qI", {
				method: "OPTIONS",
			}),
			{},
			ctx,
			cache,
		);
		expect(response.status).toBe(204);
		expect(
			await cache.match(
				new Request("https://saavn-api.nandanvarma.com/api/songs/3IoDK8qI"),
			),
		).toBeUndefined();
	});
});
