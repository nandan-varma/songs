import { cn } from "@/lib/utils";

export function Equalizer({
	playing,
	className,
}: {
	playing: boolean;
	className?: string;
}) {
	return (
		<span
			aria-hidden
			data-playing={playing}
			className={cn("equalizer flex h-3.5 items-end gap-[2px]", className)}
		>
			<span className="eq-bar h-full w-[2px] rounded-full bg-current" />
			<span className="eq-bar h-full w-[2px] rounded-full bg-current" />
			<span className="eq-bar h-full w-[2px] rounded-full bg-current" />
		</span>
	);
}
