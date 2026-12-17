import { Link } from "react-router";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";

export function NotFound() {
	return (
		<div className="flex flex-col items-center gap-2">
			<EmptyState title="Not found" />
			<Button asChild>
				<Link to="/">Back home</Link>
			</Button>
		</div>
	);
}
