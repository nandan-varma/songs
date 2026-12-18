"use client";

import {
	AudioLines,
	Home,
	LayoutGrid,
	Library,
	ListMusic,
	Plus,
	Search,
	Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { CreatePlaylistDialog } from "@/components/create-playlist-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { isLanguage } from "@/lib/languages";
import { useLibrary, useLibraryHydrated } from "@/lib/stores/library";
import { cn } from "@/lib/utils";

const LINKS = [
	{ href: "/", label: "Home", icon: Home },
	{ href: "/new", label: "New", icon: Sparkles },
	{ href: "/browse", label: "Browse", icon: LayoutGrid },
	{ href: "/search", label: "Search", icon: Search },
	{ href: "/library", label: "Library", icon: Library },
] as const;

function isActive(pathname: string, href: string) {
	if (href === "/") {
		return pathname === "/" || isLanguage(pathname.slice(1));
	}
	return pathname === href || pathname.startsWith(`${href}/`);
}

export function Brand({ showWordmark = true }: { showWordmark?: boolean }) {
	return (
		<Link
			to="/"
			aria-label="Songs home"
			className="flex items-center gap-2.5 rounded-lg transition-[opacity,transform] duration-150 ease-out hover:opacity-85 active:scale-[0.97]"
		>
			<span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
				<AudioLines className="size-4" strokeWidth={2.5} />
			</span>
			{showWordmark && (
				<span className="text-[15px] font-semibold tracking-tight">Songs</span>
			)}
		</Link>
	);
}

export function Sidebar() {
	const pathname = useLocation().pathname;
	const playlists = useLibrary((s) => s.playlists);
	const hydrated = useLibraryHydrated();
	const [creating, setCreating] = useState(false);

	return (
		<aside className="sticky top-0 hidden h-dvh flex-col border-r border-border/70 bg-background px-3 py-4 lg:flex">
			<div className="px-2.5 pb-5">
				<Brand />
			</div>
			<nav aria-label="Main" className="flex flex-col gap-0.5">
				{LINKS.map(({ href, label, icon: Icon }) => {
					const active = isActive(pathname, href);
					return (
						<Link
							key={href}
							to={href}
							aria-current={active ? "page" : undefined}
							className={cn(
								"flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.98]",
								active
									? "bg-accent text-foreground"
									: "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
							)}
						>
							<Icon className="size-[18px]" strokeWidth={active ? 2.25 : 1.9} />
							{label}
						</Link>
					);
				})}
			</nav>
			<div className="mt-6 flex min-h-0 flex-1 flex-col">
				<div className="flex items-center justify-between pb-1.5 pl-2.5">
					<h2 className="text-xs font-medium text-muted-foreground">
						Playlists
					</h2>
					<Button
						variant="ghost"
						size="icon"
						aria-label="New playlist"
						onClick={() => setCreating(true)}
						className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
					>
						<Plus className="size-4" />
					</Button>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto">
					{hydrated && playlists.length > 0 && (
						<ul className="space-y-0.5">
							{playlists.map((playlist) => {
								const active = pathname === `/library/${playlist.id}`;
								return (
									<li key={playlist.id}>
										<Link
											to={`/library/${playlist.id}`}
											aria-current={active ? "page" : undefined}
											className={cn(
												"flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.98]",
												active
													? "bg-accent text-foreground"
													: "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
											)}
										>
											<ListMusic
												className="size-4 shrink-0"
												strokeWidth={1.9}
											/>
											<span title={playlist.name} className="truncate">
												{playlist.name}
											</span>
										</Link>
									</li>
								);
							})}
						</ul>
					)}
					{hydrated && playlists.length === 0 && (
						<p className="px-2 text-xs leading-relaxed text-muted-foreground/80">
							No playlists yet.
						</p>
					)}
				</div>
			</div>
			<div className="mt-3 border-t border-border/70 pt-3">
				<ThemeToggle variant="row" />
			</div>
			<CreatePlaylistDialog open={creating} onOpenChange={setCreating} />
		</aside>
	);
}

export function BottomNav() {
	const pathname = useLocation().pathname;
	return (
		<nav
			aria-label="Main"
			className="grid grid-cols-5 border-t border-border/70 bg-background/95 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden"
		>
			{LINKS.map(({ href, label, icon: Icon }) => {
				const active = isActive(pathname, href);
				return (
					<Link
						key={href}
						to={href}
						aria-current={active ? "page" : undefined}
						className="flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium text-muted-foreground transition-[color,transform] duration-150 ease-out active:scale-[0.96] aria-[current=page]:text-foreground"
					>
						<span
							className={cn(
								"grid h-7 w-12 place-items-center rounded-full transition-colors duration-150",
								active && "bg-accent",
							)}
						>
							<Icon className="size-5" strokeWidth={active ? 2.25 : 1.9} />
						</span>
						{label}
					</Link>
				);
			})}
		</nav>
	);
}
