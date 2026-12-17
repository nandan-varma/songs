import { useEffect } from "react";

export function useDocumentTitle(title?: string | null) {
	useEffect(() => {
		document.title = title ? `${title} | Songs` : "Songs";
		return () => {
			document.title = "Songs";
		};
	}, [title]);
}
