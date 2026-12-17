import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../src/index";

afterEach(() => vi.unstubAllGlobals());

const CDN_URL = "https://aac.saavncdn.com/123/abc_96.mp4";

describe("download", () => {
	it("streams a trusted CDN file with an attachment filename", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(
				async () =>
					new Response(new Uint8Array([1, 2, 3]), {
						status: 200,
						headers: {
							"content-type": "audio/mp4",
							"content-length": "3",
						},
					}),
			),
		);

		const response = await app.request(
			`/api/download?url=${encodeURIComponent(CDN_URL)}&name=${encodeURIComponent("My/Song")}`,
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("audio/mp4");
		expect(response.headers.get("content-disposition")).toBe(
			`attachment; filename="download"; filename*=UTF-8''MySong.mp4`,
		);
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(
			new Uint8Array([1, 2, 3]),
		);
	});

	it("rejects missing and untrusted URLs", async () => {
		for (const query of [
			"",
			"?url=not-a-url",
			`?url=${encodeURIComponent("http://a.saavncdn.com/file.mp4")}`,
			`?url=${encodeURIComponent("https://example.com/file.mp4")}`,
		]) {
			const response = await app.request(`/api/download${query}`);
			expect(response.status).toBe(400);
		}
	});

	it("returns 502 when the CDN fails", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response("nope", { status: 500 })),
		);
		const response = await app.request(
			`/api/download?url=${encodeURIComponent(CDN_URL)}`,
		);
		expect(response.status).toBe(502);
	});
});
