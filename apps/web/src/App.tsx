import { BrowserRouter, Route, Routes } from "react-router";
import { ErrorBoundary } from "@/components/error-boundary";
import { NotFound } from "@/components/not-found";
import { RootLayout } from "@/components/root-layout";
import { AlbumPage } from "@/pages/AlbumPage";
import { ArtistPage } from "@/pages/ArtistPage";
import { BrowsePage } from "@/pages/BrowsePage";
import { HomePage, LanguageHomePage } from "@/pages/HomePage";
import { LibraryPage } from "@/pages/LibraryPage";
import { LocalPlaylistPage } from "@/pages/LocalPlaylistPage";
import { NewPage } from "@/pages/NewPage";
import { PlaylistPage } from "@/pages/PlaylistPage";
import { SearchPage } from "@/pages/SearchPage";
import { SongPage } from "@/pages/SongPage";

export function App() {
	return (
		<ErrorBoundary>
			<BrowserRouter>
				<Routes>
					<Route element={<RootLayout />}>
						<Route index element={<HomePage />} />
						<Route path=":lang" element={<LanguageHomePage />} />
						<Route path="song/:id" element={<SongPage />} />
						<Route path="album/:id" element={<AlbumPage />} />
						<Route path="artist/:id" element={<ArtistPage />} />
						<Route path="playlist/:id" element={<PlaylistPage />} />
						<Route path="new" element={<NewPage />} />
						<Route path="browse" element={<BrowsePage />} />
						<Route path="search" element={<SearchPage />} />
						<Route path="library" element={<LibraryPage />} />
						<Route path="library/:playlistId" element={<LocalPlaylistPage />} />
						<Route path="*" element={<NotFound />} />
					</Route>
				</Routes>
			</BrowserRouter>
		</ErrorBoundary>
	);
}
