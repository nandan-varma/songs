"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shareLink } from "@/lib/share";
import { cn } from "@/lib/utils";

export function ShareButton({
	title,
	path,
	className,
}: {
	title: string;
	path: string;
	className?: string;
}) {
	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label={`Share ${title}`}
			onClick={() => void shareLink(title, path)}
			className={cn("text-muted-foreground hover:text-foreground", className)}
		>
			<Share2 />
		</Button>
	);
}
