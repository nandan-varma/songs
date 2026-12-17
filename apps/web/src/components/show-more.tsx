import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ShowMore({
	expanded,
	total,
	onToggle,
}: {
	expanded: boolean;
	total: number;
	onToggle: () => void;
}) {
	return (
		<div className="flex justify-center pt-1">
			<Button
				variant="ghost"
				size="sm"
				onClick={onToggle}
				className="text-muted-foreground hover:text-foreground"
			>
				{expanded ? "Show less" : `Show all ${total}`}
				<ChevronDown
					className={cn(
						"transition-transform duration-200 ease-out",
						expanded && "rotate-180",
					)}
				/>
			</Button>
		</div>
	);
}
