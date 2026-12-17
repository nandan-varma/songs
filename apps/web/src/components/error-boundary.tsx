import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "@/components/states";

interface ErrorBoundaryState {
	error: Error | null;
}

export class ErrorBoundary extends Component<
	{ children: ReactNode },
	ErrorBoundaryState
> {
	override state: ErrorBoundaryState = { error: null };

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { error };
	}

	override componentDidCatch(error: Error, info: ErrorInfo) {
		console.error(error, info);
	}

	override render() {
		if (this.state.error) {
			return (
				<div className="mx-auto w-full max-w-5xl px-4 py-6">
					<ErrorState
						message={this.state.error.message}
						onRetry={() => window.location.reload()}
					/>
				</div>
			);
		}
		return this.props.children;
	}
}
