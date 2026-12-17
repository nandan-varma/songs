import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";

export const SEARCH_TYPES = [
	"all",
	"songs",
	"albums",
	"artists",
	"playlists",
] as const;

export type SearchType = (typeof SEARCH_TYPES)[number];

function isSearchType(value: string | null): value is SearchType {
	return SEARCH_TYPES.some((type) => type === value);
}

export function useSearchQuery() {
	const [params, setParams] = useSearchParams();
	const paramValue = params.get("q") ?? "";
	const [value, setValue] = useState(paramValue);
	const timer = useRef<number | null>(null);

	useEffect(() => {
		setValue(paramValue);
	}, [paramValue]);

	useEffect(
		() => () => {
			if (timer.current !== null) window.clearTimeout(timer.current);
		},
		[],
	);

	const setQuery = useCallback(
		(next: string | null) => {
			const nextValue = next ?? "";
			setValue(nextValue);
			if (timer.current !== null) window.clearTimeout(timer.current);
			timer.current = window.setTimeout(() => {
				timer.current = null;
				setParams(
					(current) => {
						const updated = new URLSearchParams(current);
						if (nextValue) updated.set("q", nextValue);
						else updated.delete("q");
						return updated;
					},
					{ replace: true },
				);
			}, 150);
		},
		[setParams],
	);

	return [value, setQuery] as const;
}

export function useSearchType() {
	const [params, setParams] = useSearchParams();
	const raw = params.get("type");
	const type: SearchType = isSearchType(raw) ? raw : "all";

	const setType = useCallback(
		(next: SearchType) => {
			setParams((current) => {
				const updated = new URLSearchParams(current);
				if (next === "all") updated.delete("type");
				else updated.set("type", next);
				return updated;
			});
		},
		[setParams],
	);

	return [type, setType] as const;
}
