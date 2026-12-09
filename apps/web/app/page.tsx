import { HomeView } from "@/components/home-view";
import { DEFAULT_LANGUAGE } from "@/lib/languages";

export const revalidate = 300;

export default function HomePage() {
	return <HomeView language={DEFAULT_LANGUAGE} />;
}
