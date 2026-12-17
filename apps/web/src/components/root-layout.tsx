import { Link, Outlet } from "react-router";
import { BottomNav, DesktopNav } from "@/components/nav";
import { MiniPlayer } from "@/components/player/mini-player";
import { Providers } from "@/components/providers";
import { SearchBox } from "@/components/search-box";
import { ThemeToggle } from "@/components/theme-toggle";

export function RootLayout() {
	return (
		<Providers>
			<div className="flex min-h-dvh flex-col">
				<header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-4 md:gap-4">
					<Link to="/" className="flex h-11 items-center text-lg font-semibold">
						Songs
					</Link>
					<DesktopNav />
					<SearchBox />
					<div className="ml-auto">
						<ThemeToggle />
					</div>
				</header>
				<main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
					<Outlet />
				</main>
				<div className="sticky bottom-0 z-30">
					<MiniPlayer />
					<BottomNav />
				</div>
			</div>
		</Providers>
	);
}
