"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSearchQuery } from "@/lib/search-params";
import { useSearchHistory } from "@/lib/stores/search";
import { cn } from "@/lib/utils";

export const SEARCH_INPUT_ID = "search-input";
const SEARCH_PATH = "/search";

function isTyping(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable ||
			/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
	);
}

function resultItems() {
	return [...document.querySelectorAll<HTMLElement>("[data-result]")];
}

function clearActive() {
	for (const item of resultItems()) delete item.dataset.active;
}

function moveActive(step: 1 | -1) {
	const items = resultItems();
	if (items.length === 0) return;
	const current = items.findIndex((item) => item.dataset.active === "true");
	clearActive();
	const next = Math.min(Math.max(current + step, 0), items.length - 1);
	const item = items[next];
	if (!item) return;
	item.dataset.active = "true";
	item.scrollIntoView({ block: "nearest" });
}

function activeItem() {
	return resultItems().find((item) => item.dataset.active === "true");
}

export function SearchBox() {
	const navigate = useNavigate();
	const pathname = useLocation().pathname;
	const onSearchPage = pathname === SEARCH_PATH;
	const [query, setQuery] = useSearchQuery();
	const remember = useSearchHistory((s) => s.remember);
	const inputRef = useRef<HTMLInputElement>(null);
	const [draft, setDraft] = useState("");
	const value = onSearchPage ? query : draft;

	useEffect(() => {
		if (onSearchPage) setDraft("");
	}, [onSearchPage]);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const shortcut =
				(event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
			const slash = event.key === "/" && !isTyping(event.target);
			if (!shortcut && !slash) return;
			event.preventDefault();
			inputRef.current?.focus();
			inputRef.current?.select();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const onChange = (next: string) => {
		clearActive();
		if (onSearchPage) setQuery(next || null);
		else {
			const replace = Boolean(draft);
			setDraft(next);
			navigate(`${SEARCH_PATH}?${new URLSearchParams({ q: next })}`, {
				replace,
			});
		}
	};

	const onKeyDown = (event: React.KeyboardEvent) => {
		switch (event.key) {
			case "ArrowDown":
			case "ArrowUp":
				event.preventDefault();
				moveActive(event.key === "ArrowDown" ? 1 : -1);
				break;
			case "Enter": {
				const item = activeItem();
				if (item) item.click();
				else remember(value);
				break;
			}
			case "Escape":
				if (value) setQuery(null);
				else inputRef.current?.blur();
				break;
		}
	};

	return (
		<search className="relative min-w-0 flex-1 lg:max-w-xl">
			<Search
				aria-hidden
				className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			/>
			<Input
				ref={inputRef}
				id={SEARCH_INPUT_ID}
				name="search"
				type="search"
				inputMode="search"
				enterKeyHint="search"
				autoComplete="off"
				spellCheck={false}
				aria-label="Search songs, albums, artists and playlists"
				aria-keyshortcuts="Meta+K Control+K /"
				placeholder="Search…"
				value={value}
				className={cn(
					"h-10 rounded-xl border-transparent bg-secondary/70 pr-3 pl-9 text-[15px] focus-visible:border-input focus-visible:bg-background sm:pr-12 sm:text-sm [&::-webkit-search-cancel-button]:hidden",
					value && "pr-11 sm:pr-11",
				)}
				onFocus={() => {
					if (!onSearchPage) navigate(SEARCH_PATH);
				}}
				onChange={(event) => onChange(event.target.value)}
				onKeyDown={onKeyDown}
			/>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Clear search"
				tabIndex={value ? 0 : -1}
				aria-hidden={!value}
				className={cn(
					"absolute top-1/2 right-1 size-8 -translate-y-1/2 rounded-lg text-muted-foreground transition-[opacity,scale,transform] duration-150 ease-out hover:text-foreground",
					value
						? "scale-100 opacity-100"
						: "pointer-events-none scale-75 opacity-0",
				)}
				onClick={() => {
					setQuery(null);
					inputRef.current?.focus();
				}}
			>
				<X className="size-4" />
			</Button>
			<kbd
				aria-hidden
				className={cn(
					"pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border bg-background/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-opacity duration-150 ease-out sm:block",
					value && "opacity-0",
				)}
			>
				⌘K
			</kbd>
		</search>
	);
}
