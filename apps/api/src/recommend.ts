import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { artistTopSongs } from "./artists.js";
import { count, query } from "./lib/validate.js";
import { suggestionsFor } from "./songs.js";

const ids = (max: number) =>
	z
		.string()
		.default("")
		.transform((value) => [
			...new Set(
				value
					.split(",")
					.map((id) => id.trim())
					.filter(Boolean),
			),
		])
		.refine((list) => list.length <= max, `at most ${max} ids`);

const params = z
	.object({ songs: ids(12), artists: ids(5), limit: count(20) })
	.refine(
		(q) => q.songs.length + q.artists.length > 0,
		"songs or artists is required",
	);

async function gather<T>(
	keys: string[],
	load: (id: string) => Promise<T[]>,
): Promise<{ data: Record<string, T[]>; failed: number }> {
	const settled = await Promise.allSettled(keys.map(load));
	const data: Record<string, T[]> = {};
	let failed = 0;
	settled.forEach((result, index) => {
		const key = keys[index] as string;
		if (result.status === "fulfilled") data[key] = result.value;
		else failed += 1;
	});
	return { data, failed };
}

export const recommend = new Hono().get("/", query(params), async (c) => {
	const q = c.req.valid("query");
	const [songs, artists] = await Promise.all([
		gather(q.songs, (id) => suggestionsFor(id, q.limit)),
		gather(q.artists, (id) => artistTopSongs(id, q.limit)),
	]);
	if (songs.failed + artists.failed === q.songs.length + q.artists.length) {
		throw new HTTPException(502, { message: "JioSaavn did not answer" });
	}
	if (songs.failed + artists.failed > 0) c.header("Cache-Control", "no-store");
	return c.json({
		success: true as const,
		data: { songs: songs.data, artists: artists.data },
	});
});
