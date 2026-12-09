import { notFound } from "next/navigation";
import { HomeView } from "@/components/home-view";
import { isLanguage, LANGUAGES } from "@/lib/languages";

export const revalidate = 300;
export const dynamicParams = false;

export const generateStaticParams = () => LANGUAGES.map((lang) => ({ lang }));

export default async function LanguageHomePage({
	params,
}: {
	params: Promise<{ lang: string }>;
}) {
	const { lang } = await params;
	if (!isLanguage(lang)) notFound();
	return <HomeView language={lang} />;
}
