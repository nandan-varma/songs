import { Navigate, useParams, useSearchParams } from "react-router";
import { HomeView } from "@/components/home-view";
import { NotFound } from "@/components/not-found";
import { DEFAULT_LANGUAGE, isLanguage } from "@/lib/languages";

export function HomePage() {
	const [params] = useSearchParams();
	const lang = params.get("lang");
	if (lang && /^[a-z]+$/.test(lang))
		return <Navigate to={`/${lang}`} replace />;
	return <HomeView language={DEFAULT_LANGUAGE} />;
}

export function LanguageHomePage() {
	const { lang } = useParams();
	if (!isLanguage(lang)) return <NotFound />;
	return <HomeView language={lang} />;
}
