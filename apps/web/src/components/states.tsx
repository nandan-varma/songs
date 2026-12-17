import { type LucideIcon, RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
	icon: Icon,
	as: Heading = "p",
	title,
	hint,
	action,
	className,
}: {
	icon?: LucideIcon;
	as?: "h1" | "p";
	title: string;
	hint?: string;
	action?: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center gap-4 px-6 py-12 text-center",
				className,
			)}
		>
			{Icon && (
				<span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
					<Icon aria-hidden className="size-5" strokeWidth={1.75} />
				</span>
			)}
			<div className="max-w-xs space-y-1.5">
				<Heading className="text-base font-semibold tracking-tight break-words text-balance">
					{title}
				</Heading>
				{hint && (
					<p className="text-sm leading-relaxed text-muted-foreground text-pretty">
						{hint}
					</p>
				)}
			</div>
			{action}
		</div>
	);
}

export function ErrorState({
	message = "Something went wrong",
	hint = "Check your connection and try again.",
	onRetry,
	compact = false,
}: {
	message?: string;
	hint?: string;
	onRetry?: () => void;
	compact?: boolean;
}) {
	return (
		<div
			role="alert"
			className={cn(
				"flex flex-col items-center gap-3 text-center",
				compact ? "py-6" : "py-10",
			)}
		>
			{!compact && (
				<span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
					<TriangleAlert aria-hidden className="size-5" strokeWidth={1.75} />
				</span>
			)}
			<div className="max-w-xs space-y-1">
				<p className="text-sm font-medium text-balance">{message}</p>
				{hint && (
					<p className="text-[13px] leading-relaxed text-muted-foreground text-pretty">
						{hint}
					</p>
				)}
			</div>
			{onRetry && (
				<Button variant="secondary" size="sm" onClick={onRetry}>
					<RotateCw className="size-3.5" /> Try again
				</Button>
			)}
		</div>
	);
}
