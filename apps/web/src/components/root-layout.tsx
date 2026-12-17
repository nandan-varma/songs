import { useCallback } from "react";
import { Outlet, useLocation } from "react-router";
import { BottomNav, Brand, Sidebar } from "@/components/nav";
import { MiniPlayer } from "@/components/player/mini-player";
import { Providers } from "@/components/providers";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";

export function RootLayout() {
	const { pathname } = useLocation();

	const scrollToTop = useCallback((node: HTMLDivElement | null) => {
		if (node) window.scrollTo(0, 0);
	}, []);

	return (
		<Providers>
			<a href="#main" className="skip-link">
				Skip to content
			</a>
			<div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
				<Sidebar />
				<div className="flex min-h-dvh min-w-0 flex-col">
					<header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
						<div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2">
							<div className="flex size-11 items-center justify-center lg:hidden">
								<Brand showWordmark={false} />
							</div>
							<SearchBox />
							<div className="ml-auto flex items-center lg:hidden">
								<ThemeToggle />
							</div>
						</div>
					</header>
					<main
						id="main"
						tabIndex={-1}
						className="flex-1 px-4 py-4 outline-none sm:px-6 lg:px-8 lg:py-5"
					>
						<div
							key={pathname}
							ref={scrollToTop}
							className="page-enter mx-auto w-full max-w-6xl"
						>
							<Outlet />
						</div>
					</main>
					<div className="sticky bottom-0 z-30">
						<MiniPlayer />
						<BottomNav />
					</div>
				</div>
			</div>
		</Providers>
	);
}
