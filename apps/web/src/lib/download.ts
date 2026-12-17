import { API_URL } from "@/lib/api/client";
import type { Track } from "@/lib/models";

export function downloadHref(track: Track): string {
	const name = `${track.title} - ${track.artists.map((a) => a.name).join(", ")}`;
	return `${API_URL}/api/download?${new URLSearchParams({ url: track.audioUrl, name })}`;
}
