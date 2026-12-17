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
				<div className="grid min-h-dvh place-items-center px-4">
					<ErrorState
						message="This screen crashed"
						hint={this.state.error.message}
						onRetry={() => window.location.reload()}
					/>
				</div>
			);
		}
		return this.props.children;
	}
}
