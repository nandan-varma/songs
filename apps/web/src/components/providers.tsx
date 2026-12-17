"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { startEngine } from "@/lib/player/engine";
import { useLibrary } from "@/lib/stores/library";
import { usePlayer } from "@/lib/stores/player";
import { useSearchHistory } from "@/lib/stores/search";
import { ThemeProvider, useTheme } from "@/lib/theme";

function ThemedToaster() {
	const { resolvedTheme } = useTheme();
	return (
		<Toaster
			position="top-center"
			theme={resolvedTheme}
			toastOptions={{
				duration: 3000,
				className: "font-sans",
				style: {
					borderRadius: "0.75rem",
					border: "1px solid var(--border)",
					background: "var(--popover)",
					color: "var(--popover-foreground)",
					fontSize: "13px",
				},
			}}
		/>
	);
}

export function Providers({ children }: { children: React.ReactNode }) {
	const [queryClient] = useState(
		() =>
			new QueryClient({
				defaultOptions: { queries: { staleTime: 5 * 60_000, retry: 1 } },
			}),
	);

	useEffect(() => {
		void usePlayer.persist.rehydrate();
		void useLibrary.persist.rehydrate();
		void useSearchHistory.persist.rehydrate();
		return startEngine();
	}, []);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (
				event.code !== "Space" ||
				event.repeat ||
				event.metaKey ||
				event.ctrlKey ||
				event.altKey
			) {
				return;
			}
			const target = event.target;
			if (
				target instanceof HTMLElement &&
				(target.isContentEditable ||
					target.closest(
						"input, textarea, select, button, a, [role='button'], [role='menuitem'], [role='slider'], [role='dialog'], [role='tab'], [role='checkbox'], [role='switch']",
					))
			) {
				return;
			}
			const { queue, toggle } = usePlayer.getState();
			if (queue.length === 0) return;
			event.preventDefault();
			toggle();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<ThemeProvider>
			<QueryClientProvider client={queryClient}>
				{children}
				<ThemedToaster />
			</QueryClientProvider>
		</ThemeProvider>
	);
}
