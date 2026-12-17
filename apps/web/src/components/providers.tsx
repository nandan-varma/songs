"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { startEngine } from "@/lib/player/engine";
import { useLibrary } from "@/lib/stores/library";
import { usePlayer } from "@/lib/stores/player";
import { useSearchHistory } from "@/lib/stores/search";
import { ThemeProvider } from "@/lib/theme";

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

	return (
		<ThemeProvider>
			<QueryClientProvider client={queryClient}>
				{children}
				<Toaster position="top-center" />
			</QueryClientProvider>
		</ThemeProvider>
	);
}
