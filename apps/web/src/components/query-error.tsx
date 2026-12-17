import { NotFound } from "@/components/not-found";
import { ErrorState } from "@/components/states";
import { ApiError } from "@/lib/api/client";

export function QueryError({
	error,
	onRetry,
}: {
	error: unknown;
	onRetry: () => void;
}) {
	if (
		error instanceof ApiError &&
		(error.status === 404 || error.status === 400)
	) {
		return <NotFound />;
	}
	return (
		<ErrorState
			message={error instanceof Error ? error.message : undefined}
			onRetry={onRetry}
		/>
	);
}
