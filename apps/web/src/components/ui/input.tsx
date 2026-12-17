import type * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
	return (
		<input
			className={cn(
				"h-11 w-full rounded-lg border border-input bg-background px-3 text-base transition-[border-color,background-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none sm:text-sm",
				className,
			)}
			{...props}
		/>
	);
}
