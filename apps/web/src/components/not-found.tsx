import { ArrowLeft, SearchX } from "lucide-react";
import { Link } from "react-router";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/lib/use-document-title";

export function NotFound() {
	useDocumentTitle("Page not found");
	return (
		<div className="grid min-h-[calc(100dvh-14rem)] place-items-center">
			<EmptyState
				as="h1"
				icon={SearchX}
				title="Page not found"
				hint="This link doesn’t lead anywhere. Head back home."
				action={
					<Button asChild variant="secondary">
						<Link to="/">
							<ArrowLeft /> Go home
						</Link>
					</Button>
				}
			/>
		</div>
	);
}
